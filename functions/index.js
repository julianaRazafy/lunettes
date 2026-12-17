/**
 * Import function triggers from their respective submodules:
 *
 * const {onCall} = require("firebase-functions/v2/https");
 * const {onDocumentWritten} = require("firebase-functions/v2/firestore");
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

const {setGlobalOptions} = require("firebase-functions");
const {onRequest, onCall, HttpsError} = require("firebase-functions/https");
const {defineSecret} = require("firebase-functions/params");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const Stripe = require("stripe");

admin.initializeApp();
const db = admin.firestore();

// For cost control, you can set the maximum number of containers that can be
// running at the same time. This helps mitigate the impact of unexpected
// traffic spikes by instead downgrading performance. This limit is a
// per-function limit.
setGlobalOptions({ maxInstances: 10 });

// Secrets stockés via `firebase functions:secrets:set NOM_DU_SECRET`
// (jamais dans un fichier .env ou committé dans le repo)
const STRIPE_SECRET_KEY = defineSecret("STRIPE_SECRET_KEY");
const STRIPE_WEBHOOK_SECRET = defineSecret("STRIPE_WEBHOOK_SECRET");

// IDs de prix Stripe (visibles dans le dashboard, pas sensibles)
const PRICE_IDS = {
  monthly: "price_1TyZLR1eBftVVas8cVIYOEnp",
  yearly: "price_1TyZLR1eBftVVas8AHNAPetN",
};
const STRIPE_API_VERSION = "2025-03-31.basil";

/**
 * Appelée par le client (utilisateur authentifié) pour démarrer un
 * abonnement. Crée une session Stripe Checkout et renvoie son URL.
 * Le client ne manipule jamais la clé secrète Stripe.
 */
exports.createCheckoutSession = onCall(
  { secrets: [STRIPE_SECRET_KEY] },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Connexion requise.");
    }

    const plan = request.data?.plan;
    if (plan !== "monthly" && plan !== "yearly") {
      throw new HttpsError("invalid-argument", "plan doit être 'monthly' ou 'yearly'.");
    }

    const stripe = new Stripe(STRIPE_SECRET_KEY.value(), {
      apiVersion: STRIPE_API_VERSION,
    });
    const uid = request.auth.uid;

    // Réutilise le customer Stripe existant si l'utilisateur en a déjà un
    const userRef = db.collection("users").doc(uid);
    const userSnap = await userRef.get();
    let customerId = userSnap.exists ? userSnap.data()?.stripeCustomerId : null;

    if (!customerId) {
      const customer = await stripe.customers.create({
        metadata: { firebaseUID: uid },
      });
      customerId = customer.id;
      await userRef.set({ stripeCustomerId: customerId }, { merge: true });
    }

    const origin = "https://lunette-34417.web.app";

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: PRICE_IDS[plan], quantity: 1 }],
      success_url: `${origin}/?payment=success`,
      cancel_url: `${origin}/?payment=cancelled`,
      metadata: { firebaseUID: uid },
      subscription_data: { metadata: { firebaseUID: uid } },
    });

    return { url: session.url };
  }
);

/**
 * Endpoint appelé directement par Stripe (webhook), jamais par le client.
 * Vérifie la signature puis met à jour users/{uid}.subscription via
 * l'Admin SDK, qui contourne les règles Firestore — le client ne peut
 * donc jamais écrire ce champ lui-même.
 */
exports.stripeWebhook = onRequest(
  { secrets: [STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET] },
  async (req, res) => {
    const stripe = new Stripe(STRIPE_SECRET_KEY.value(), {
      apiVersion: STRIPE_API_VERSION,
    });
    const sig = req.headers["stripe-signature"];

    let event;
    try {
      event = stripe.webhooks.constructEvent(
        req.rawBody,
        sig,
        STRIPE_WEBHOOK_SECRET.value()
      );
    } catch (err) {
      logger.error("Signature webhook invalide:", err.message);
      res.status(400).send(`Webhook Error: ${err.message}`);
      return;
    }

    async function setSubscriptionForCustomer(customerId, data) {
      const snap = await db
        .collection("users")
        .where("stripeCustomerId", "==", customerId)
        .limit(1)
        .get();
      if (snap.empty) {
        logger.error("Aucun utilisateur trouvé pour le customer Stripe:", customerId);
        return;
      }
      await snap.docs[0].ref.set({ subscription: data }, { merge: true });
    }

    try {
      switch (event.type) {
        case "checkout.session.completed": {
          const session = event.data.object;
          const subscription = await stripe.subscriptions.retrieve(session.subscription);
          await setSubscriptionForCustomer(session.customer, {
            status: subscription.status,
            plan: subscription.items.data[0]?.price?.id,
            currentPeriodEnd: subscription.current_period_end,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
          break;
        }
        case "invoice.paid": {
          const invoice = event.data.object;
          if (invoice.subscription) {
            const subscription = await stripe.subscriptions.retrieve(invoice.subscription);
            await setSubscriptionForCustomer(invoice.customer, {
              status: subscription.status,
              plan: subscription.items.data[0]?.price?.id,
              currentPeriodEnd: subscription.current_period_end,
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
          }
          break;
        }
        case "customer.subscription.updated": {
          const subscription = event.data.object;
          await setSubscriptionForCustomer(subscription.customer, {
            status: subscription.status,
            plan: subscription.items.data[0]?.price?.id,
            currentPeriodEnd: subscription.current_period_end,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
          break;
        }
        case "customer.subscription.deleted": {
          const subscription = event.data.object;
          await setSubscriptionForCustomer(subscription.customer, {
            status: "canceled",
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
          break;
        }
        default:
          // Événement non géré, ignoré volontairement
          break;
      }

      res.status(200).send({ received: true });
    } catch (err) {
      logger.error("Erreur traitement webhook:", err);
      res.status(500).send("Erreur interne");
    }
  }
);
