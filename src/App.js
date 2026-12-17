import { useState, useEffect, useRef, useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { getFunctions, httpsCallable } from "firebase/functions";
import { useAuth, AuthProvider } from "./context/AuthContext";
import { useBabiesSync } from "./hooks/useBabiesSync";
import AuthScreen from "./components/AuthScreen";

// ─── TRANSLATIONS ────────────────────────────────────────────────
const T = {
  fr: {
    appName:"lunette", appSubtitle:"suivi bébé",
    tabs:["Accueil","Allaitement","Sommeil","Historique","Bébé"],
    feeding:"Allaitement", sleep:"Sommeil", history:"Historique", home:"Accueil", baby:"Bébé",
    startFeeding:"Démarrer", stopFeeding:"Terminer",
    breast_left:"Sein gauche", breast_right:"Sein droit", bottle:"Biberon",
    feedingActive:"Tétée en cours", duration:"Durée",
    lastFeeding:"Dernière tétée", noFeeding:"Aucune tétée enregistrée",
    addBottle:"Ajouter biberon", bottleAmount:"Quantité (ml)",
    addBottleNoTimer:"Ajouter sans chronomètre", timerDuration:"Durée chronométrée",
    diapers:"Couches", pee:"Pipi", poop:"Caca", mixed:"Mixte", noDiapers:"Aucune couche enregistrée", lastDiaper:"Dernier change", diaperChange:"Change de couche",
    backupTitle:"Sauvegarde des données", backupDesc:"Exporte toutes tes données (sauf les rubriques de l'onglet Santé) dans un fichier que tu pourras réimporter plus tard ou sur un autre appareil.", exportBackup:"Exporter une sauvegarde", importBackup:"Importer une sauvegarde", exportBackupPdfBtn:"Exporter un résumé en PDF", importSuccess:"Sauvegarde importée avec succès !", importError:"Fichier invalide. Vérifie qu'il s'agit bien d'une sauvegarde Lunette.", importConfirm:"Importer cette sauvegarde remplacera toutes les données actuelles. Continuer ?", exportCsvTitle:"Export pour le pédiatre", exportCsvDesc:"Génère un PDF avec les mesures, médicaments, couches, dentition, aliments, symptômes et vaccins de ce bébé.", exportCsv:"Exporter en PDF",
    notifTitle:"Notifications du navigateur", notifDesc:"Alertes sommeil/tétée même hors de l'app",
    colorThemeTitle:"Apparence", colorThemes:{abricot:"Abricot",sauge:"Sauge",lavande:"Lavande",terracotta:"Terre cuite"},
    health:"Santé",
    teethTitle:"Dentition", teethCountLabel:"Nombre de dents", teethEpisodesTitle:"Poussées dentaires", addTeethEpisode:"Ajouter une poussée", noTeethEpisodes:"Aucune poussée enregistrée",
    teethSymptomsList:["Salivation","Irritabilité","Joues rouges","Fièvre légère","Refus de manger","Troubles du sommeil"],
    foodTitle:"Aliments solides", foodNamePlaceholder:"Nom de l'aliment (ex: Carotte)", foodLiked:"Aimé", foodAllergy:"Allergie", foodDisliked:"N'aime pas", noFoods:"Aucun aliment enregistré",
    symptomsTitle:"Symptômes", symptomTypes:["Vomissements","Toux","Fièvre","Éruption cutanée","Diarrhée","Nez bouché"], noSymptoms:"Aucun symptôme enregistré",
    vaccinesTitle:"Vaccins", addVaccine:"Ajouter un vaccin", vaccineName:"Nom du vaccin", vaccineDate:"Date", vaccineNote:"Note", noVaccines:"Aucun vaccin enregistré",
    confirm:"Confirmer", cancel:"Annuler", delete:"Supprimer", save:"Enregistrer",
    babySleeping:"Bébé dort 😴", babyAwake:"Bébé éveillé ☀️",
    startSleep:"Coucher bébé", stopSleep:"Bébé réveillé",
    lastSleep:"Dernier sommeil", noSleep:"Aucun sommeil enregistré",
    cycles:"Cycles", nap:"Sieste", night:"Nuit",
    feedingHistory:"Tétées & Biberons", sleepHistory:"Sommeils",
    noHistory:"Aucun historique", ago:"il y a", min:"min", hrs:"h", ml:"ml",
    goodSleep:"Bon sommeil", lightSleep:"Sommeil léger", deepSleep:"Sommeil profond",
    cycleInfo:"Un cycle bébé ≈ 45-90 min selon l'âge",
    feedingTip:"Prochain sein :", totalFeedings:"Tétées", totalSleepTime:"Sommeil",
    selectType:"Type",
    profileTitle:"Profil de bébé", babyName:"Prénom", birthDate:"Date de naissance",
    birthWeight:"Poids de naissance (g)",
    ageLabel:"âge", daysOld:"jours", weeksOld:"sem.", monthsOld:"mois",
    hydration:"Hydratation", glasses:"verres d'eau",
    mood:"Mon humeur", moodLabel:["Épuisée 😩","Difficile 😔","Ça va 😐","Bien 🙂","Super ! 😊"],
    meds:"Médicaments", addMed:"Ajouter", medName:"Médicament", medDose:"Dose",
    medTime:"Heure", medNote:"Note", noMeds:"Aucun médicament",
    growth:"Croissance", weight:"Poids (g)", height:"Taille (cm)", addMeasure:"Ajouter mesure",
    darkMode:"Mode nuit auto",
    tipSwitchBaby:"Changer de bébé", tipNightModeOn:"Activer le mode nuit", tipNightModeOff:"Activer le mode jour", tipSelectLang:"Changer de langue",
    alertSleepLong:"⚠️ Bébé dort depuis plus de 4h", alertFeedingLong:"⏰ Dernière tétée il y a plus de 3h",
    tipsTitle:"Conseils selon l'âge",
    tips:{
      "0-1":["8 à 12 tétées par jour sont normales les premières semaines","Une perte de poids jusqu'à 10% est normale entre J3 et J5, puis le poids remonte","Les pleurs en fin de journée (coliques) sont fréquents et culminent vers 6 semaines","Le sommeil se fait par cycles courts de 45 à 60 minutes, jour et nuit confondus"],
      "1-3":["Les tétées s'espacent progressivement, mais chaque bébé a son propre rythme","Les pics de croissance (vers 3 semaines, 6 semaines, 3 mois) augmentent temporairement l'appétit","Le sourire social apparaît généralement entre 6 et 8 semaines","Les nuits commencent parfois à s'allonger, sans que cela soit systématique"],
      "3-6":["Le rythme veille-sommeil commence à se structurer sur 24h","Les poussées dentaires peuvent débuter, avec salivation accrue et irritabilité","Vers 4-6 mois, observez les signes de prêt pour la diversification alimentaire","Les siestes se régularisent généralement en 2 à 3 temps de repos par jour"],
      "6-12":["Le lait reste l'aliment principal jusqu'à 12 mois, les repas solides le complètent","Les nuits sont souvent interrompues par les poussées dentaires ou l'angoisse de séparation","Les besoins en fer augmentent après 6 mois, le lait seul ne suffit plus","Chaque bébé progresse à son propre rythme, les comparaisons ne sont pas utiles"],
    },
    alimentTitle:"Conseils alimentaires",
    feedingTips:{
      "0-1":["Le lait maternel ou infantile couvre tous les besoins nutritionnels jusqu'à 6 mois","Aucune eau, jus ou aliment solide n'est nécessaire avant 6 mois","L'allaitement à la demande aide à réguler naturellement la production de lait","Les tétées efficaces durent généralement 10 à 20 minutes par sein"],
      "1-3":["Continuez le lait maternel ou infantile de façon exclusive","Les selles peuvent changer de fréquence sans que cela soit inquiétant","Repérez les signes de faim avant les pleurs : succion des mains, agitation, tête qui tourne","Une supplémentation en vitamine D est souvent recommandée, demandez à votre pédiatre"],
      "3-6":["Entre 4 et 6 mois, observez si bébé tient sa tête et s'intéresse à la nourriture","Commencez par des purées lisses et un seul aliment à la fois","Espacez l'introduction de nouveaux aliments de 3 jours pour repérer une éventuelle allergie","Le lait reste prioritaire, les premiers repas solides sont un complément, pas un remplacement"],
      "6-12":["Variez les textures progressivement : purées, morceaux fondants, puis petits morceaux","Évitez le sel, le sucre ajouté et le miel avant 12 mois (risque de botulisme)","Proposez de l'eau dans une tasse aux repas, en petite quantité","Les repas deviennent un moment d'exploration : laissez bébé toucher et goûter"],
    },
    sleepNight:"Nuit", sleepNap:"Sieste", typeLabel:"Type", summaryToday:"Aujourd'hui",
    hydrationTip:"L'allaitement nécessite environ 2,5L d'eau par jour",
    myBabies:"Mes bébés", addBaby:"Ajouter un bébé", deleteBaby:"Supprimer ce bébé",
    deleteBabyConfirm:"Supprimer ce bébé et toutes ses données ?",
    babyNumber:"Bébé", babyAvatar:"Avatar", boy:"Garçon", girl:"Fille", neutral:"Neutre",
    day:"Jour", month:"Mois", year:"Année",
    monthNames:["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"],
    subscriptionTitle:"Abonnement", currentPlanFree:"Version gratuite", currentPlanPro:"Lunette Pro ✓",
    switchToFree:"Repasser en gratuit", switchToProBtn:"Passer Pro",
    accountTitle:"Compte", connectedAs:"Connecté en tant que", localModeLabel:"Mode local (aucun compte)",
    logoutBtn:"Se déconnecter", logoutConfirm:"Se déconnecter ? Tes données resteront sur ce téléphone si tu es en mode local, sinon elles restent sur ton compte.",
    connectAccountBtn:"Se connecter / créer un compte",
    resetDataTitle:"Données de ce bébé",
    resetDataDesc:"Efface définitivement les tétées, sommeils, mesures, médicaments et couches de ce bébé.",
    resetDataBtn:"Effacer toutes les données",
    resetDataConfirm:"Effacer toutes les données de ce bébé ? Cette action est irréversible.",
    // Paywall
    proLabel:"PRO", freeLabel:"GRATUIT",
    paywallTitle:"Passe à Lunette Pro 🌟",
    paywallSubtitle:"Débloquez toutes les fonctionnalités pour accompagner bébé au quotidien",
    paywallFeatures:["👶 Plusieurs bébés","📅 Historique complet","📏 Suivi croissance & médicaments","🌙 Mode nuit + conseils par âge","💧 Hydratation & humeur maman","🔔 Rappel prochain sein"],
    monthly:"Mensuel", yearly:"Annuel", saveDiscount:"Économisez 37%",
    monthlyPrice:"3,99€", monthlyPer:"/mois",
    yearlyPrice:"29,99€", yearlyPer:"/an",
    trialBtn:"Essayer 3 jours gratuits",
    trialNote:"Puis 3,99€/mois · Résiliable à tout moment",
    alreadyPro:"J'ai déjà un abonnement",
    checkoutSignIn:"Connectez-vous à votre compte pour vous abonner.",
    checkoutError:"Impossible d'ouvrir le paiement. Réessayez dans un instant.",
    checkoutLoading:"Ouverture du paiement…",
    freeLimits:"Version gratuite — fonctionnalités limitées",
    historyLocked:"L'historique complet est disponible en Pro",
    multiBabyLocked:"Ajouter plusieurs bébés est une fonctionnalité Pro",
    continueWithFree:"Continuer en gratuit",
    lockedFeature:"Fonctionnalité Pro",
  },
  en: {
    appName:"lunette", appSubtitle:"baby tracker",
    tabs:["Home","Feeding","Sleep","History","Baby"],
    feeding:"Feeding", sleep:"Sleep", history:"History", home:"Home", baby:"Baby",
    startFeeding:"Start", stopFeeding:"Stop",
    breast_left:"Left breast", breast_right:"Right breast", bottle:"Bottle",
    feedingActive:"Feeding in progress", duration:"Duration",
    lastFeeding:"Last feeding", noFeeding:"No feeding recorded",
    addBottle:"Add bottle", bottleAmount:"Amount (ml)",
    addBottleNoTimer:"Add without timer", timerDuration:"Timed duration",
    diapers:"Diapers", pee:"Wet", poop:"Dirty", mixed:"Both", noDiapers:"No diaper changes recorded", lastDiaper:"Last change", diaperChange:"Diaper change",
    backupTitle:"Data backup", backupDesc:"Export all your data (except the Health tab items) to a file you can restore later or on another device.", exportBackup:"Export backup", importBackup:"Import backup", exportBackupPdfBtn:"Export a PDF summary", importSuccess:"Backup imported successfully!", importError:"Invalid file. Please check it's a Lunette backup.", importConfirm:"Importing this backup will replace all current data. Continue?", exportCsvTitle:"Export for pediatrician", exportCsvDesc:"Generate a PDF with this baby's measures, medications, diapers, teething, foods, symptoms and vaccines.", exportCsv:"Export as PDF",
    notifTitle:"Browser notifications", notifDesc:"Sleep/feeding alerts even outside the app",
    colorThemeTitle:"Appearance", colorThemes:{abricot:"Apricot",sauge:"Sage",lavande:"Lavender",terracotta:"Terracotta"},
    health:"Health",
    teethTitle:"Teething", teethCountLabel:"Number of teeth", teethEpisodesTitle:"Teething episodes", addTeethEpisode:"Log an episode", noTeethEpisodes:"No episodes recorded",
    teethSymptomsList:["Drooling","Irritability","Red cheeks","Mild fever","Refusing food","Sleep disruption"],
    foodTitle:"Solid foods", foodNamePlaceholder:"Food name (e.g. Carrot)", foodLiked:"Liked", foodAllergy:"Allergy", foodDisliked:"Disliked", noFoods:"No foods recorded",
    symptomsTitle:"Symptoms", symptomTypes:["Vomiting","Cough","Fever","Rash","Diarrhea","Stuffy nose"], noSymptoms:"No symptoms recorded",
    vaccinesTitle:"Vaccines", addVaccine:"Add a vaccine", vaccineName:"Vaccine name", vaccineDate:"Date", vaccineNote:"Note", noVaccines:"No vaccines recorded",
    confirm:"Confirm", cancel:"Cancel", delete:"Delete", save:"Save",
    babySleeping:"Baby is sleeping 😴", babyAwake:"Baby is awake ☀️",
    startSleep:"Put to sleep", stopSleep:"Baby woke up",
    lastSleep:"Last sleep", noSleep:"No sleep recorded",
    cycles:"Cycles", nap:"Nap", night:"Night",
    feedingHistory:"Feedings & Bottles", sleepHistory:"Sleeps",
    noHistory:"No history yet", ago:"ago", min:"min", hrs:"h", ml:"ml",
    goodSleep:"Good sleep", lightSleep:"Light sleep", deepSleep:"Deep sleep",
    cycleInfo:"Baby sleep cycle ≈ 45-90 min depending on age",
    feedingTip:"Next breast:", totalFeedings:"Feedings", totalSleepTime:"Sleep",
    selectType:"Type",
    profileTitle:"Baby Profile", babyName:"Name", birthDate:"Birth date",
    birthWeight:"Birth weight (g)",
    ageLabel:"age", daysOld:"days", weeksOld:"wks", monthsOld:"mo.",
    hydration:"Hydration", glasses:"glasses of water",
    mood:"My mood", moodLabel:["Exhausted 😩","Hard day 😔","Okay 😐","Good 🙂","Great! 😊"],
    meds:"Medications", addMed:"Add", medName:"Medication", medDose:"Dose",
    medTime:"Time", medNote:"Note", noMeds:"No medications",
    growth:"Growth", weight:"Weight (g)", height:"Height (cm)", addMeasure:"Add measure",
    darkMode:"Auto night mode",
    tipSwitchBaby:"Switch baby", tipNightModeOn:"Turn on night mode", tipNightModeOff:"Turn on day mode", tipSelectLang:"Change language",
    alertSleepLong:"⚠️ Baby sleeping over 4h", alertFeedingLong:"⏰ Last feeding 3h+ ago",
    tipsTitle:"Tips by age",
    tips:{
      "0-1":["8-12 feedings per day is normal in the early weeks","Losing up to 10% of birth weight by day 3-5 is normal, weight then rebounds","Evening fussiness (colic) is common and peaks around 6 weeks","Sleep happens in short 45-60 min cycles, day and night"],
      "1-3":["Feedings gradually space out, but every baby has their own rhythm","Growth spurts (around 3 weeks, 6 weeks, 3 months) temporarily increase appetite","Social smiling usually appears between 6-8 weeks","Nights may start to lengthen, though not for every baby"],
      "3-6":["A day/night sleep rhythm starts to form","Teething may begin, with more drooling and fussiness","Around 4-6 months, watch for signs of readiness for solids","Naps usually settle into 2-3 periods per day"],
      "6-12":["Milk remains the main food source until 12 months, solids complement it","Nights are often disrupted by teething or separation anxiety","Iron needs increase after 6 months, breast milk alone isn't enough","Every baby develops at their own pace, comparisons aren't helpful"],
    },
    alimentTitle:"Feeding tips",
    feedingTips:{
      "0-1":["Breast milk or formula covers all nutritional needs until 6 months","No water, juice or solid food is needed before 6 months","Feeding on demand helps regulate milk supply naturally","Effective feeds usually last 10-20 minutes per breast"],
      "1-3":["Continue breast milk or formula exclusively","Stool frequency can change without it being a concern","Spot hunger cues before crying: hand sucking, rooting, restlessness","Vitamin D supplements are often recommended, ask your pediatrician"],
      "3-6":["Between 4-6 months, check if baby holds their head up and shows interest in food","Start with smooth purées, one new food at a time","Wait 3 days between new foods to spot possible allergies","Milk stays the priority, first solids are a complement not a replacement"],
      "6-12":["Gradually vary textures: purées, soft lumps, then small pieces","Avoid added salt, sugar and honey before 12 months (botulism risk)","Offer water in a cup at meals, in small amounts","Meals become a time for exploration, let baby touch and taste"],
    },
    sleepNight:"Night", sleepNap:"Nap", typeLabel:"Type", summaryToday:"Today",
    hydrationTip:"Breastfeeding requires about 2.5L of water per day",
    myBabies:"My babies", addBaby:"Add a baby", deleteBaby:"Delete this baby",
    deleteBabyConfirm:"Delete this baby and all their data?",
    babyNumber:"Baby", babyAvatar:"Avatar", boy:"Boy", girl:"Girl", neutral:"Neutral",
    day:"Day", month:"Month", year:"Year",
    monthNames:["January","February","March","April","May","June","July","August","September","October","November","December"],
    subscriptionTitle:"Subscription", currentPlanFree:"Free version", currentPlanPro:"Lunette Pro ✓",
    switchToFree:"Switch to free", switchToProBtn:"Go Pro",
    accountTitle:"Account", connectedAs:"Signed in as", localModeLabel:"Local mode (no account)",
    logoutBtn:"Log out", logoutConfirm:"Log out? Your data stays on this phone in local mode, or on your account otherwise.",
    connectAccountBtn:"Sign in / create an account",
    resetDataTitle:"This baby's data",
    resetDataDesc:"Permanently delete feedings, sleeps, measures, medications and diaper logs for this baby.",
    resetDataBtn:"Erase all data",
    resetDataConfirm:"Erase all data for this baby? This cannot be undone.",
    proLabel:"PRO", freeLabel:"FREE",
    paywallTitle:"Upgrade to Lunette Pro 🌟",
    paywallSubtitle:"Unlock all features to support your baby every day",
    paywallFeatures:["👶 Multiple babies","📅 Full history","📏 Growth & medication tracking","🌙 Night mode + age tips","💧 Hydration & mom mood","🔔 Next breast reminder"],
    monthly:"Monthly", yearly:"Yearly", saveDiscount:"Save 37%",
    monthlyPrice:"€3.99", monthlyPer:"/month",
    yearlyPrice:"€29.99", yearlyPer:"/year",
    trialBtn:"Try 3 days free",
    trialNote:"Then €3.99/month · Cancel anytime",
    alreadyPro:"I already have a subscription",
    checkoutSignIn:"Sign in to your account to subscribe.",
    checkoutError:"Unable to open checkout. Please try again.",
    checkoutLoading:"Opening checkout…",
    freeLimits:"Free version — limited features",
    historyLocked:"Full history is available in Pro",
    multiBabyLocked:"Multiple babies is a Pro feature",
    continueWithFree:"Continue with free",
    lockedFeature:"Pro feature",
  },
  es: {
    appName:"lunette", appSubtitle:"seguimiento bebé",
    tabs:["Inicio","Lactancia","Sueño","Historial","Bebé"],
    feeding:"Lactancia", sleep:"Sueño", history:"Historial", home:"Inicio", baby:"Bebé",
    startFeeding:"Iniciar", stopFeeding:"Terminar",
    breast_left:"Pecho izquierdo", breast_right:"Pecho derecho", bottle:"Biberón",
    feedingActive:"Toma en curso", duration:"Duración",
    lastFeeding:"Última toma", noFeeding:"Sin tomas registradas",
    addBottle:"Agregar biberón", bottleAmount:"Cantidad (ml)",
    addBottleNoTimer:"Agregar sin cronómetro", timerDuration:"Duración cronometrada",
    diapers:"Pañales", pee:"Pipí", poop:"Caca", mixed:"Mixto", noDiapers:"Sin cambios registrados", lastDiaper:"Último cambio", diaperChange:"Cambio de pañal",
    backupTitle:"Copia de seguridad", backupDesc:"Exporta todos tus datos (excepto los elementos de la pestaña Salud) a un archivo que podrás restaurar después o en otro dispositivo.", exportBackup:"Exportar copia", importBackup:"Importar copia", exportBackupPdfBtn:"Exportar un resumen en PDF", importSuccess:"¡Copia importada con éxito!", importError:"Archivo no válido. Verifica que sea una copia de Lunette.", importConfirm:"Importar esta copia reemplazará todos los datos actuales. ¿Continuar?", exportCsvTitle:"Exportar para el pediatra", exportCsvDesc:"Genera un PDF con las medidas, medicamentos, pañales, dentición, alimentos, síntomas y vacunas de este bebé.", exportCsv:"Exportar PDF",
    notifTitle:"Notificaciones del navegador", notifDesc:"Alertas de sueño/toma incluso fuera de la app",
    colorThemeTitle:"Apariencia", colorThemes:{abricot:"Albaricoque",sauge:"Salvia",lavande:"Lavanda",terracotta:"Terracota"},
    health:"Salud",
    teethTitle:"Dentición", teethCountLabel:"Número de dientes", teethEpisodesTitle:"Brotes de dentición", addTeethEpisode:"Registrar un brote", noTeethEpisodes:"Sin brotes registrados",
    teethSymptomsList:["Babeo","Irritabilidad","Mejillas rojas","Fiebre leve","Rechazo de comida","Sueño alterado"],
    foodTitle:"Alimentos sólidos", foodNamePlaceholder:"Nombre del alimento (ej: Zanahoria)", foodLiked:"Le gustó", foodAllergy:"Alergia", foodDisliked:"No le gustó", noFoods:"Sin alimentos registrados",
    symptomsTitle:"Síntomas", symptomTypes:["Vómitos","Tos","Fiebre","Erupción","Diarrea","Nariz tapada"], noSymptoms:"Sin síntomas registrados",
    vaccinesTitle:"Vacunas", addVaccine:"Agregar vacuna", vaccineName:"Nombre de la vacuna", vaccineDate:"Fecha", vaccineNote:"Nota", noVaccines:"Sin vacunas registradas",
    confirm:"Confirmar", cancel:"Cancelar", delete:"Eliminar", save:"Guardar",
    babySleeping:"Bebé duerme 😴", babyAwake:"Bebé despierto ☀️",
    startSleep:"Acostar bebé", stopSleep:"Bebé despertó",
    lastSleep:"Último sueño", noSleep:"Sin sueños registrados",
    cycles:"Ciclos", nap:"Siesta", night:"Noche",
    feedingHistory:"Tomas y Biberones", sleepHistory:"Sueños",
    noHistory:"Sin historial", ago:"hace", min:"min", hrs:"h", ml:"ml",
    goodSleep:"Buen sueño", lightSleep:"Sueño ligero", deepSleep:"Sueño profundo",
    cycleInfo:"Ciclo de sueño bebé ≈ 45-90 min según edad",
    feedingTip:"Próximo pecho:", totalFeedings:"Tomas", totalSleepTime:"Sueño",
    selectType:"Tipo",
    profileTitle:"Perfil del bebé", babyName:"Nombre", birthDate:"Fecha de nacimiento",
    birthWeight:"Peso al nacer (g)",
    ageLabel:"edad", daysOld:"días", weeksOld:"sem.", monthsOld:"meses",
    hydration:"Hidratación", glasses:"vasos de agua",
    mood:"Mi estado", moodLabel:["Agotada 😩","Difícil 😔","Bien 😐","Muy bien 🙂","¡Genial! 😊"],
    meds:"Medicamentos", addMed:"Agregar", medName:"Medicamento", medDose:"Dosis",
    medTime:"Hora", medNote:"Nota", noMeds:"Sin medicamentos",
    growth:"Crecimiento", weight:"Peso (g)", height:"Talla (cm)", addMeasure:"Agregar medida",
    darkMode:"Modo noche auto",
    tipSwitchBaby:"Cambiar de bebé", tipNightModeOn:"Activar modo noche", tipNightModeOff:"Activar modo día", tipSelectLang:"Cambiar idioma",
    alertSleepLong:"⚠️ Bebé duerme +4h", alertFeedingLong:"⏰ Última toma hace +3h",
    tipsTitle:"Consejos por edad",
    tips:{
      "0-1":["8-12 tomas al día es normal las primeras semanas","Perder hasta 10% del peso al nacer entre el día 3-5 es normal, luego se recupera","El llanto vespertino (cólicos) es común y culmina hacia las 6 semanas","El sueño ocurre en ciclos cortos de 45-60 min, día y noche"],
      "1-3":["Las tomas se espacian poco a poco, pero cada bebé tiene su ritmo","Los brotes de crecimiento (3, 6 semanas, 3 meses) aumentan el apetito temporalmente","La sonrisa social suele aparecer entre las 6-8 semanas","Las noches pueden empezar a alargarse, aunque no en todos los bebés"],
      "3-6":["Empieza a formarse un ritmo de sueño día/noche","Pueden empezar los dientes, con más saliva e irritabilidad","Hacia los 4-6 meses, observa señales de estar listo para sólidos","Las siestas suelen organizarse en 2-3 periodos al día"],
      "6-12":["La leche sigue siendo el alimento principal hasta los 12 meses","Las noches suelen alterarse por los dientes o la ansiedad de separación","Las necesidades de hierro aumentan tras los 6 meses","Cada bebé avanza a su propio ritmo, las comparaciones no ayudan"],
    },
    alimentTitle:"Consejos de alimentación",
    feedingTips:{
      "0-1":["La leche materna o de fórmula cubre todas las necesidades hasta los 6 meses","No se necesita agua, zumo ni sólidos antes de los 6 meses","La lactancia a demanda regula la producción de leche de forma natural","Las tomas eficaces duran 10-20 minutos por pecho"],
      "1-3":["Continúa con leche materna o de fórmula de forma exclusiva","La frecuencia de las deposiciones puede cambiar sin ser preocupante","Detecta señales de hambre antes del llanto: chuparse las manos, agitación","Se suele recomendar vitamina D, consulta al pediatra"],
      "3-6":["Entre 4-6 meses, observa si el bebé sostiene la cabeza y muestra interés por la comida","Empieza con purés suaves, un alimento nuevo a la vez","Espera 3 días entre alimentos nuevos para detectar alergias","La leche sigue siendo prioritaria, los sólidos son un complemento"],
      "6-12":["Varía las texturas poco a poco: purés, trocitos blandos, luego trozos pequeños","Evita sal, azúcar añadida y miel antes de los 12 meses (riesgo de botulismo)","Ofrece agua en vaso durante las comidas, en poca cantidad","Las comidas son momentos de explorar: deja que el bebé toque y pruebe"],
    },
    sleepNight:"Noche", sleepNap:"Siesta", typeLabel:"Tipo", summaryToday:"Hoy",
    hydrationTip:"La lactancia requiere ~2.5L de agua al día",
    myBabies:"Mis bebés", addBaby:"Agregar bebé", deleteBaby:"Eliminar bebé",
    deleteBabyConfirm:"¿Eliminar este bebé y todos sus datos?",
    babyNumber:"Bebé", babyAvatar:"Avatar", boy:"Niño", girl:"Niña", neutral:"Neutro",
    day:"Día", month:"Mes", year:"Año",
    monthNames:["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"],
    subscriptionTitle:"Suscripción", currentPlanFree:"Versión gratuita", currentPlanPro:"Lunette Pro ✓",
    switchToFree:"Volver a gratis", switchToProBtn:"Pasar a Pro",
    accountTitle:"Cuenta", connectedAs:"Conectado como", localModeLabel:"Modo local (sin cuenta)",
    logoutBtn:"Cerrar sesión", logoutConfirm:"¿Cerrar sesión? Tus datos permanecen en este teléfono en modo local, o en tu cuenta en caso contrario.",
    connectAccountBtn:"Iniciar sesión / crear cuenta",
    resetDataTitle:"Datos de este bebé",
    resetDataDesc:"Borra permanentemente tomas, sueños, medidas, medicamentos y pañales de este bebé.",
    resetDataBtn:"Borrar todos los datos",
    resetDataConfirm:"¿Borrar todos los datos de este bebé? Esta acción no se puede deshacer.",
    proLabel:"PRO", freeLabel:"GRATIS",
    paywallTitle:"Pásate a Lunette Pro 🌟",
    paywallSubtitle:"Desbloquea todas las funciones para acompañar a tu bebé",
    paywallFeatures:["👶 Varios bebés","📅 Historial completo","📏 Crecimiento & medicamentos","🌙 Modo noche + consejos","💧 Hidratación & humor","🔔 Recordatorio pecho"],
    monthly:"Mensual", yearly:"Anual", saveDiscount:"Ahorra 37%",
    monthlyPrice:"3,99€", monthlyPer:"/mes",
    yearlyPrice:"29,99€", yearlyPer:"/año",
    trialBtn:"Prueba 3 días gratis",
    trialNote:"Luego 3,99€/mes · Cancela cuando quieras",
    alreadyPro:"Ya tengo suscripción",
    checkoutSignIn:"Inicia sesión en tu cuenta para suscribirte.",
    checkoutError:"No se pudo abrir el pago. Inténtalo de nuevo.",
    checkoutLoading:"Abriendo el pago…",
    freeLimits:"Versión gratuita — funciones limitadas",
    historyLocked:"El historial completo está en Pro",
    multiBabyLocked:"Varios bebés es una función Pro",
    continueWithFree:"Continuar gratis",
    lockedFeature:"Función Pro",
  },
  de: {
    appName:"lunette", appSubtitle:"baby-tracker",
    tabs:["Start","Stillen","Schlaf","Verlauf","Baby"],
    feeding:"Stillen", sleep:"Schlaf", history:"Verlauf", home:"Start", baby:"Baby",
    startFeeding:"Starten", stopFeeding:"Beenden",
    breast_left:"Linke Brust", breast_right:"Rechte Brust", bottle:"Flasche",
    feedingActive:"Stillen läuft", duration:"Dauer",
    lastFeeding:"Letztes Stillen", noFeeding:"Kein Stillen aufgezeichnet",
    addBottle:"Flasche hinzufügen", bottleAmount:"Menge (ml)",
    addBottleNoTimer:"Ohne Timer hinzufügen", timerDuration:"Gemessene Dauer",
    diapers:"Windeln", pee:"Pipi", poop:"Kacka", mixed:"Gemischt", noDiapers:"Keine Wechsel erfasst", lastDiaper:"Letzter Wechsel", diaperChange:"Windelwechsel",
    backupTitle:"Datensicherung", backupDesc:"Exportiere alle Daten (außer den Einträgen im Tab Gesundheit) in eine Datei, die du später oder auf einem anderen Gerät wiederherstellen kannst.", exportBackup:"Sicherung exportieren", importBackup:"Sicherung importieren", exportBackupPdfBtn:"PDF-Zusammenfassung exportieren", importSuccess:"Sicherung erfolgreich importiert!", importError:"Ungültige Datei. Bitte prüfe, ob es sich um eine Lunette-Sicherung handelt.", importConfirm:"Der Import ersetzt alle aktuellen Daten. Fortfahren?", exportCsvTitle:"Export für den Kinderarzt", exportCsvDesc:"Erstellt ein PDF mit Messungen, Medikamenten, Windelwechseln, Zahnung, Nahrung, Symptomen und Impfungen dieses Babys.", exportCsv:"Als PDF exportieren",
    notifTitle:"Browser-Benachrichtigungen", notifDesc:"Schlaf-/Fütterungsalarme auch außerhalb der App",
    colorThemeTitle:"Erscheinungsbild", colorThemes:{abricot:"Aprikose",sauge:"Salbei",lavande:"Lavendel",terracotta:"Terrakotta"},
    health:"Gesundheit",
    teethTitle:"Zahnen", teethCountLabel:"Anzahl Zähne", teethEpisodesTitle:"Zahnungsschübe", addTeethEpisode:"Schub erfassen", noTeethEpisodes:"Keine Schübe erfasst",
    teethSymptomsList:["Sabbern","Reizbarkeit","Rote Wangen","Leichtes Fieber","Nahrungsverweigerung","Schlafstörung"],
    foodTitle:"Feste Nahrung", foodNamePlaceholder:"Name des Lebensmittels (z.B. Karotte)", foodLiked:"Gemocht", foodAllergy:"Allergie", foodDisliked:"Nicht gemocht", noFoods:"Keine Lebensmittel erfasst",
    symptomsTitle:"Symptome", symptomTypes:["Erbrechen","Husten","Fieber","Hautausschlag","Durchfall","Verstopfte Nase"], noSymptoms:"Keine Symptome erfasst",
    vaccinesTitle:"Impfungen", addVaccine:"Impfung hinzufügen", vaccineName:"Name der Impfung", vaccineDate:"Datum", vaccineNote:"Notiz", noVaccines:"Keine Impfungen erfasst",
    confirm:"Bestätigen", cancel:"Abbrechen", delete:"Löschen", save:"Speichern",
    babySleeping:"Baby schläft 😴", babyAwake:"Baby ist wach ☀️",
    startSleep:"Baby schlafen legen", stopSleep:"Baby wach",
    lastSleep:"Letzter Schlaf", noSleep:"Kein Schlaf aufgezeichnet",
    cycles:"Zyklen", nap:"Nickerchen", night:"Nacht",
    feedingHistory:"Stillzeiten & Flaschen", sleepHistory:"Schlafzeiten",
    noHistory:"Kein Verlauf", ago:"vor", min:"Min", hrs:"Std", ml:"ml",
    goodSleep:"Guter Schlaf", lightSleep:"Leichter Schlaf", deepSleep:"Tiefschlaf",
    cycleInfo:"Babyschlafzyklus ≈ 45-90 Min je nach Alter",
    feedingTip:"Nächste Brust:", totalFeedings:"Mahlzeiten", totalSleepTime:"Schlafzeit",
    selectType:"Typ",
    profileTitle:"Baby-Profil", babyName:"Name", birthDate:"Geburtsdatum",
    birthWeight:"Geburtsgewicht (g)",
    ageLabel:"Alter", daysOld:"Tage", weeksOld:"Wo.", monthsOld:"Mo.",
    hydration:"Hydration", glasses:"Gläser Wasser",
    mood:"Meine Stimmung", moodLabel:["Erschöpft 😩","Schwerer Tag 😔","OK 😐","Gut 🙂","Super! 😊"],
    meds:"Medikamente", addMed:"Hinzufügen", medName:"Medikament", medDose:"Dosis",
    medTime:"Zeit", medNote:"Notiz", noMeds:"Keine Medikamente",
    growth:"Wachstum", weight:"Gewicht (g)", height:"Größe (cm)", addMeasure:"Hinzufügen",
    darkMode:"Nachtmodus auto",
    tipSwitchBaby:"Baby wechseln", tipNightModeOn:"Nachtmodus aktivieren", tipNightModeOff:"Tagmodus aktivieren", tipSelectLang:"Sprache ändern",
    alertSleepLong:"⚠️ Baby schläft seit über 4h", alertFeedingLong:"⏰ Letzte Mahlzeit vor über 3h",
    tipsTitle:"Tipps nach Alter",
    tips:{
      "0-1":["8-12 Mahlzeiten/Tag sind in den ersten Wochen normal","Ein Gewichtsverlust bis 10% an Tag 3-5 ist normal, danach steigt das Gewicht wieder","Abendliches Quengeln (Koliken) ist häufig, Höhepunkt um die 6. Woche","Schlaf erfolgt in kurzen Zyklen von 45-60 Min, Tag und Nacht"],
      "1-3":["Die Mahlzeiten werden allmählich seltener, jedes Baby hat seinen Rhythmus","Wachstumsschübe (ca. 3, 6 Wochen, 3 Monate) erhöhen vorübergehend den Appetit","Das soziale Lächeln erscheint meist zwischen Woche 6-8","Nächte können länger werden, aber nicht bei jedem Baby"],
      "3-6":["Ein Tag/Nacht-Schlafrhythmus beginnt sich zu bilden","Zahnen kann beginnen, mit mehr Speichelfluss und Unruhe","Ab 4-6 Monaten auf Anzeichen für Beikostreife achten","Nickerchen ordnen sich meist in 2-3 Phasen pro Tag"],
      "6-12":["Milch bleibt bis 12 Monate die Hauptnahrung, feste Kost ergänzt sie","Nächte sind oft durch Zahnen oder Trennungsangst gestört","Der Eisenbedarf steigt nach 6 Monaten an","Jedes Baby entwickelt sich in seinem eigenen Tempo"],
    },
    alimentTitle:"Ernährungstipps",
    feedingTips:{
      "0-1":["Mutter- oder Säuglingsmilch deckt bis 6 Monate alle Bedürfnisse","Vor 6 Monaten sind Wasser, Saft oder feste Nahrung nicht nötig","Stillen nach Bedarf reguliert die Milchproduktion natürlich","Effektives Stillen dauert meist 10-20 Min pro Brust"],
      "1-3":["Weiter ausschließlich Mutter- oder Säuglingsmilch geben","Die Häufigkeit des Stuhlgangs kann sich ändern, ohne besorgniserregend zu sein","Hungerzeichen vor dem Weinen erkennen: Händesaugen, Unruhe, Suchreflex","Vitamin-D-Gabe wird oft empfohlen, Kinderarzt fragen"],
      "3-6":["Zwischen 4-6 Monaten prüfen, ob Baby den Kopf hält und Interesse an Essen zeigt","Mit glatten Pürees beginnen, ein neues Lebensmittel nach dem anderen","3 Tage zwischen neuen Lebensmitteln warten, um Allergien zu erkennen","Milch bleibt vorrangig, erste feste Kost ist eine Ergänzung"],
      "6-12":["Texturen langsam variieren: Pürees, weiche Stückchen, dann kleine Stücke","Salz, Zucker und Honig vor 12 Monaten vermeiden (Botulismus-Risiko)","Wasser in kleinen Mengen aus einer Tasse anbieten","Mahlzeiten werden zur Entdeckungszeit, Baby darf anfassen und probieren"],
    },
    sleepNight:"Nacht", sleepNap:"Nickerchen", typeLabel:"Typ", summaryToday:"Heute",
    hydrationTip:"Stillen erfordert ca. 2,5L Wasser pro Tag",
    myBabies:"Meine Babys", addBaby:"Baby hinzufügen", deleteBaby:"Baby löschen",
    deleteBabyConfirm:"Dieses Baby und alle Daten löschen?",
    babyNumber:"Baby", babyAvatar:"Avatar", boy:"Junge", girl:"Mädchen", neutral:"Neutral",
    day:"Tag", month:"Monat", year:"Jahr",
    monthNames:["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"],
    subscriptionTitle:"Abonnement", currentPlanFree:"Kostenlose Version", currentPlanPro:"Lunette Pro ✓",
    switchToFree:"Zurück zu kostenlos", switchToProBtn:"Zu Pro wechseln",
    accountTitle:"Konto", connectedAs:"Angemeldet als", localModeLabel:"Lokaler Modus (kein Konto)",
    logoutBtn:"Abmelden", logoutConfirm:"Abmelden? Deine Daten bleiben im lokalen Modus auf diesem Telefon, sonst in deinem Konto.",
    connectAccountBtn:"Anmelden / Konto erstellen",
    resetDataTitle:"Daten dieses Babys",
    resetDataDesc:"Stillzeiten, Schlaf, Messungen, Medikamente und Windelwechsel dieses Babys dauerhaft löschen.",
    resetDataBtn:"Alle Daten löschen",
    resetDataConfirm:"Alle Daten dieses Babys löschen? Dies kann nicht widerrufen werden.",
    proLabel:"PRO", freeLabel:"GRATIS",
    paywallTitle:"Upgrade zu Lunette Pro 🌟",
    paywallSubtitle:"Alle Funktionen für deinen Baby-Alltag freischalten",
    paywallFeatures:["👶 Mehrere Babys","📅 Vollständiger Verlauf","📏 Wachstum & Medikamente","🌙 Nachtmodus + Tipps","💧 Hydration & Stimmung","🔔 Brustseiten-Erinnerung"],
    monthly:"Monatlich", yearly:"Jährlich", saveDiscount:"37% sparen",
    monthlyPrice:"3,99€", monthlyPer:"/Monat",
    yearlyPrice:"29,99€", yearlyPer:"/Jahr",
    trialBtn:"3 Tage kostenlos testen",
    trialNote:"Dann 3,99€/Monat · Jederzeit kündbar",
    alreadyPro:"Ich habe bereits ein Abo",
    checkoutSignIn:"Melde dich an, um ein Abo abzuschließen.",
    checkoutError:"Die Zahlung konnte nicht geöffnet werden. Bitte versuche es erneut.",
    checkoutLoading:"Zahlung wird geöffnet…",
    freeLimits:"Kostenlose Version — eingeschränkte Funktionen",
    historyLocked:"Vollständiger Verlauf ist in Pro verfügbar",
    multiBabyLocked:"Mehrere Babys ist eine Pro-Funktion",
    continueWithFree:"Kostenlos fortfahren",
    lockedFeature:"Pro-Funktion",
  },
  zh: {
    appName:"lunette", appSubtitle:"宝宝追踪",
    tabs:["主页","哺乳","睡眠","记录","宝宝"],
    feeding:"哺乳", sleep:"睡眠", history:"记录", home:"主页", baby:"宝宝",
    startFeeding:"开始", stopFeeding:"结束",
    breast_left:"左侧喂奶", breast_right:"右侧喂奶", bottle:"奶瓶",
    feedingActive:"正在哺乳", duration:"时长",
    lastFeeding:"上次哺乳", noFeeding:"暂无记录",
    addBottle:"添加奶瓶", bottleAmount:"奶量 (ml)",
    addBottleNoTimer:"不计时添加", timerDuration:"计时时长",
    diapers:"尿布", pee:"尿", poop:"便便", mixed:"混合", noDiapers:"暂无换尿布记录", lastDiaper:"上次更换", diaperChange:"换尿布",
    backupTitle:"数据备份", backupDesc:"将所有数据（不含「健康」标签页内容）导出为文件，可在以后或在其他设备上恢复。", exportBackup:"导出备份", importBackup:"导入备份", exportBackupPdfBtn:"导出PDF摘要", importSuccess:"备份导入成功！", importError:"文件无效，请确认这是Lunette备份文件。", importConfirm:"导入此备份将替换所有当前数据，是否继续？", exportCsvTitle:"导出给儿科医生", exportCsvDesc:"生成包含该宝宝测量、药物、尿布、出牙、辅食、症状和疫苗记录的PDF文件。", exportCsv:"导出PDF",
    notifTitle:"浏览器通知", notifDesc:"即使不在应用内也能收到睡眠/喂养提醒",
    colorThemeTitle:"外观", colorThemes:{abricot:"杏色",sauge:"鼠尾草绿",lavande:"薰衣草",terracotta:"陶土色"},
    health:"健康",
    teethTitle:"长牙", teethCountLabel:"牙齿数量", teethEpisodesTitle:"长牙记录", addTeethEpisode:"记录长牙", noTeethEpisodes:"暂无长牙记录",
    teethSymptomsList:["流口水","烦躁","脸颊发红","轻微发热","拒食","睡眠不安"],
    foodTitle:"固体食物", foodNamePlaceholder:"食物名称（例如：胡萝卜）", foodLiked:"喜欢", foodAllergy:"过敏", foodDisliked:"不喜欢", noFoods:"暂无食物记录",
    symptomsTitle:"症状", symptomTypes:["呕吐","咳嗽","发热","皮疹","腹泻","鼻塞"], noSymptoms:"暂无症状记录",
    vaccinesTitle:"疫苗", addVaccine:"添加疫苗", vaccineName:"疫苗名称", vaccineDate:"日期", vaccineNote:"备注", noVaccines:"暂无疫苗记录",
    confirm:"确认", cancel:"取消", delete:"删除", save:"保存",
    babySleeping:"宝宝正在睡觉 😴", babyAwake:"宝宝醒着 ☀️",
    startSleep:"宝宝入睡", stopSleep:"宝宝醒来",
    lastSleep:"上次睡眠", noSleep:"暂无睡眠记录",
    cycles:"周期", nap:"小睡", night:"夜间",
    feedingHistory:"哺乳 & 奶瓶", sleepHistory:"睡眠记录",
    noHistory:"暂无历史记录", ago:"前", min:"分钟", hrs:"小时", ml:"毫升",
    goodSleep:"睡得好", lightSleep:"浅睡眠", deepSleep:"深度睡眠",
    cycleInfo:"宝宝睡眠周期 ≈ 45-90 分钟",
    feedingTip:"下次:", totalFeedings:"哺乳", totalSleepTime:"睡眠",
    selectType:"类型",
    profileTitle:"宝宝档案", babyName:"姓名", birthDate:"出生日期",
    birthWeight:"出生体重 (g)",
    ageLabel:"年龄", daysOld:"天", weeksOld:"周", monthsOld:"月",
    hydration:"补水", glasses:"杯水",
    mood:"我的心情", moodLabel:["精疲力竭 😩","很难熬 😔","还好 😐","不错 🙂","很棒！ 😊"],
    meds:"药物", addMed:"添加", medName:"药物名称", medDose:"剂量",
    medTime:"时间", medNote:"备注", noMeds:"无药物记录",
    growth:"生长发育", weight:"体重 (g)", height:"身高 (cm)", addMeasure:"添加测量",
    darkMode:"自动夜间模式",
    tipSwitchBaby:"切换宝宝", tipNightModeOn:"开启夜间模式", tipNightModeOff:"开启日间模式", tipSelectLang:"切换语言",
    alertSleepLong:"⚠️ 宝宝已睡超过4小时", alertFeedingLong:"⏰ 上次哺乳超过3小时",
    tipsTitle:"按月龄建议",
    tips:{
      "0-1":["每天8-12次哺乳在最初几周是正常的","第3-5天体重减轻最多10%是正常的，之后会回升","傍晚烦躁（肠绞痛）很常见，约在6周时达到高峰","睡眠以45-60分钟的短周期进行，不分昼夜"],
      "1-3":["哺乳间隔逐渐拉长，但每个宝宝节奏不同","生长猛长期（约3周、6周、3个月）会暂时增加食欲","社交性微笑通常在6-8周出现","夜间睡眠可能开始延长，但并非每个宝宝都如此"],
      "3-6":["昼夜睡眠节律开始形成","可能开始长牙，伴随流口水增多和烦躁","4-6个月左右，注意添加辅食的准备信号","小睡通常会固定为每天2-3次"],
      "6-12":["12个月前奶仍是主要食物，辅食是补充","夜间睡眠常因长牙或分离焦虑被打断","6个月后对铁的需求增加","每个宝宝发育节奏不同，无需比较"],
    },
    alimentTitle:"喂养建议",
    feedingTips:{
      "0-1":["母乳或配方奶可满足6个月前的所有营养需求","6个月前不需要水、果汁或固体食物","按需哺乳有助于自然调节奶量","有效的哺乳通常每侧持续10-20分钟"],
      "1-3":["继续单一母乳或配方奶喂养","大便频率可能改变，无需担心","在哭闹前识别饥饿信号：吸手、寻乳反射、不安","常建议补充维生素D，请咨询儿科医生"],
      "3-6":["4-6个月时，观察宝宝是否能抬头并对食物表现兴趣","从细腻的泥状食物开始，每次只引入一种新食物","新食物之间间隔3天以观察过敏反应","奶仍是优先，初期辅食是补充而非替代"],
      "6-12":["逐步改变质地：泥状、软块，再到小块","12个月前避免添加盐、糖和蜂蜜（肉毒杆菌风险）","正餐时用杯子提供少量水","用餐成为探索时刻：让宝宝触摸和品尝"],
    },
    sleepNight:"夜间", sleepNap:"小睡", typeLabel:"类型", summaryToday:"今天",
    hydrationTip:"哺乳每天需要约2.5升水",
    myBabies:"我的宝宝们", addBaby:"添加宝宝", deleteBaby:"删除此宝宝",
    deleteBabyConfirm:"删除此宝宝及所有数据？",
    babyNumber:"宝宝", babyAvatar:"头像", boy:"男宝", girl:"女宝", neutral:"中性",
    day:"日", month:"月", year:"年",
    monthNames:["一月","二月","三月","四月","五月","六月","七月","八月","九月","十月","十一月","十二月"],
    subscriptionTitle:"订阅", currentPlanFree:"免费版", currentPlanPro:"Lunette Pro ✓",
    switchToFree:"切换回免费版", switchToProBtn:"升级Pro",
    accountTitle:"账户", connectedAs:"已登录：", localModeLabel:"本地模式（无账户）",
    logoutBtn:"退出登录", logoutConfirm:"确定退出登录吗？本地模式下数据保留在本设备，否则保留在你的账户中。",
    connectAccountBtn:"登录 / 创建账户",
    resetDataTitle:"该宝宝的数据",
    resetDataDesc:"永久删除该宝宝的哺乳、睡眠、测量、药物和尿布记录。",
    resetDataBtn:"清除所有数据",
    resetDataConfirm:"清除该宝宝的所有数据？此操作无法撤销。",
    proLabel:"PRO", freeLabel:"免费",
    paywallTitle:"升级到 Lunette Pro 🌟",
    paywallSubtitle:"解锁所有功能，每天陪伴宝宝成长",
    paywallFeatures:["👶 多个宝宝","📅 完整记录","📏 成长追踪和药物","🌙 夜间模式+月龄建议","💧 补水和心情追踪","🔔 下次侧提醒"],
    monthly:"每月", yearly:"每年", saveDiscount:"省37%",
    monthlyPrice:"€3.99", monthlyPer:"/月",
    yearlyPrice:"€29.99", yearlyPer:"/年",
    trialBtn:"免费试用3天",
    trialNote:"之后每月€3.99 · 随时取消",
    alreadyPro:"我已有订阅",
    checkoutSignIn:"请登录账户后订阅。",
    checkoutError:"无法打开付款页面，请重试。",
    checkoutLoading:"正在打开付款页面…",
    freeLimits:"免费版 — 功能有限",
    historyLocked:"完整记录需要Pro版",
    multiBabyLocked:"多个宝宝是Pro功能",
    continueWithFree:"继续免费使用",
    lockedFeature:"Pro功能",
  },
};

const LANGS=[{code:"fr",label:"Français",flag:"🇫🇷"},{code:"en",label:"English",flag:"🇬🇧"},{code:"es",label:"Español",flag:"🇪🇸"},{code:"de",label:"Deutsch",flag:"🇩🇪"},{code:"zh",label:"中文",flag:"🇨🇳"}];
const AVATARS={girl:["👧","🌸","🦋","🌺","💗","🌷","🧁","🦄"],boy:["👦","🚀","🦁","⚽","🚂","🐻","🌊","🎸"],neutral:["🌟","🐣","🍀","🌈","🎈","🐥","🌙","⭐"]};
const MIN_BIRTH_YEAR = 2021;
const COLOR_THEMES = {
  abricot: {accent:"#c9874e", purple:"#7b4fd4", green:"#2a9d8f", swatch:["#c9874e","#7b4fd4","#2a9d8f"]},
  sauge:   {accent:"#7d9471", purple:"#9b85c4", green:"#c9874e", swatch:["#7d9471","#9b85c4","#c9874e"]},
  lavande: {accent:"#9b85c4", purple:"#e0879a", green:"#7d9471", swatch:["#9b85c4","#e0879a","#7d9471"]},
  terracotta: {accent:"#c97a5c", purple:"#5b8a7a", green:"#d9a05b", swatch:["#c97a5c","#5b8a7a","#d9a05b"]},
};

// ─── HELPERS ────────────────────────────────────────────────────
const fmtDur=(ms,t)=>{if(!ms||ms<0)return`0 ${t.min}`;const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor((s%3600)/60);return h>0?`${h}${t.hrs} ${m}${t.min}`:`${m} ${t.min}`;};
const fmtTime=ts=>new Date(ts).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
const fmtDate=ts=>new Date(ts).toLocaleDateString([],{day:"2-digit",month:"2-digit"});
const getBabyAge=bd=>{if(!bd)return null;return Math.floor((Date.now()-new Date(bd).getTime())/86400000);};
const getAgeLabel=(days,t)=>{if(days===null)return"";if(days<0)return"";if(days<14)return`${days} ${t.daysOld}`;if(days<90)return`${Math.floor(days/7)} ${t.weeksOld}`;return`${Math.floor(days/30)} ${t.monthsOld}`;};
const getAgeBucket=days=>{const m=(days||0)/30;if(m<1)return"0-1";if(m<3)return"1-3";if(m<6)return"3-6";return"6-12";};
const getCycleDur=days=>Math.min(45+((days||0)/30)*3.75,90);
const isNight=()=>{const h=new Date().getHours();return h>=22||h<6;};
// Traduit un symptôme stocké (index numérique = nouveau format) dans la langue active.
// Compatibilité: si une ancienne entrée a été enregistrée en texte (avant ce correctif),
// on retrouve l'index correspondant en cherchant dans toutes les langues.
const translateFromList=(value,t,listKey)=>{
  if(typeof value==="number") return t[listKey][value]??value;
  for(const code in T){const idx=T[code][listKey].indexOf(value);if(idx!==-1)return t[listKey][idx];}
  return value;
};
const symptomLabel=(type,t)=>translateFromList(type,t,"symptomTypes");
const teethSymptomLabel=(s,t)=>translateFromList(s,t,"teethSymptomsList");
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch{return d;}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}}};
const newBaby=(id)=>({id,profile:{name:"",birthDate:"",birthWeight:""},feedings:[],sleeps:[],measures:[],meds:[],diapers:[],teethCount:0,teethEvents:[],foods:[],symptoms:[],vaccines:[],lastBreast:"breast_left",avatar:"🌟",gender:"neutral"});

// ─── DATE SELECTOR (Jour / Mois / Année) ─────────────────────────
function DateSelector({value, onChange, t, S}) {
  const parts = value ? value.split("-") : ["","",""];
  const yy = parts[0]||"", mm = parts[1]||"", dd = parts[2]||"";
  const currentYear = new Date().getFullYear();
  const years=[]; for(let y=currentYear;y>=MIN_BIRTH_YEAR;y--) years.push(y);
  const daysInMonth=(y,m)=> (y&&m) ? new Date(Number(y),Number(m),0).getDate() : 31;
  const dayCount = daysInMonth(yy,mm);
  const days = Array.from({length:dayCount},(_,i)=>i+1);

  const handle=(newDd,newMm,newYy)=>{
    if(newDd&&newMm&&newYy){
      const maxDay=daysInMonth(newYy,newMm);
      const clampedDd=Math.min(Number(newDd),maxDay);
      onChange(`${newYy}-${String(newMm).padStart(2,"0")}-${String(clampedDd).padStart(2,"0")}`);
    }
  };
  const selStyle={...S.input, padding:"11px 6px", textAlign:"center", cursor:"pointer", WebkitAppearance:"none"};
  return (
    <div style={{display:"flex",gap:6}}>
      <select style={{...selStyle,flex:0.8}} value={dd} onChange={e=>handle(e.target.value, mm||"01", yy||String(currentYear))}>
        <option value="">{t.day}</option>
        {days.map(d=><option key={d} value={String(d).padStart(2,"0")}>{d}</option>)}
      </select>
      <select style={{...selStyle,flex:1.5}} value={mm} onChange={e=>handle(dd||"01", e.target.value, yy||String(currentYear))}>
        <option value="">{t.month}</option>
        {t.monthNames.map((mn,i)=><option key={i} value={String(i+1).padStart(2,"0")}>{mn}</option>)}
      </select>
      <select style={{...selStyle,flex:1}} value={yy} onChange={e=>handle(dd||"01", mm||"01", e.target.value)}>
        <option value="">{t.year}</option>
        {years.map(y=><option key={y} value={y}>{y}</option>)}
      </select>
    </div>
  );
}

// ─── NUMBER STEPPER (+ / -) ──────────────────────────────────────
function Stepper({value, onChange, step=1, min=0, max=99999, S, border, card, text}) {
  const val = parseFloat(value)||0;
  const btnStyle={width:42,height:42,borderRadius:12,border:`2px solid ${border}`,background:card,color:text,fontSize:20,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontFamily:"'DM Sans',sans-serif"};
  return (
    <div style={{display:"flex",alignItems:"center",gap:8}}>
      <button type="button" onClick={()=>onChange(String(Math.max(min, Math.round((val-step)*100)/100)))} style={btnStyle}>−</button>
      <input type="number" value={value} onChange={e=>onChange(e.target.value)} style={{...S.input,textAlign:"center"}}/>
      <button type="button" onClick={()=>onChange(String(Math.min(max, Math.round((val+step)*100)/100)))} style={btnStyle}>+</button>
    </div>
  );
}

// ─── PAYWALL COMPONENT ──────────────────────────────────────────
function Paywall({t, onClose, onUpgrade, onCheckout, checkoutPending, checkoutMessage, dark, card, text, sub, border, accent, purple}) {
  const [plan, setPlan] = useState("monthly");

  return (
    <div style={{position:"fixed",inset:0,zIndex:500,display:"flex",flexDirection:"column",justifyContent:"flex-end"}}>
      <div onClick={onClose} style={{position:"absolute",inset:0,background:"rgba(0,0,0,0.6)",backdropFilter:"blur(4px)"}}/>
      <div className="lw" style={{position:"relative",background:dark?"#0f0f1e":card,borderRadius:"28px 28px 0 0",padding:"28px 20px 44px",animation:"slideUp 0.4s ease"}}>
        <div style={{textAlign:"center",marginBottom:16}}>
          <div style={{fontSize:44,marginBottom:8}}>👑</div>
          <div style={{fontSize:19,fontWeight:700,fontFamily:"'Playfair Display',serif",color:text,marginBottom:6}}>{t.paywallTitle}</div>
          <div style={{fontSize:12,color:sub,maxWidth:280,margin:"0 auto",lineHeight:1.5}}>{t.paywallSubtitle}</div>
        </div>
        <div style={{background:dark?"#1a1a2e":"#fdf6f0",borderRadius:16,padding:"14px 16px",marginBottom:18}}>
          {t.paywallFeatures.map((f,i)=>(
            <div key={i} style={{fontSize:13,color:text,padding:"5px 0",display:"flex",alignItems:"center",gap:8,borderBottom:i<t.paywallFeatures.length-1?`1px solid ${dark?"#2a2a3e":"#f0e4d7"}`:"none"}}>
              <span style={{color:"#27ae60",fontSize:14}}>✓</span> {f}
            </div>
          ))}
        </div>
        <div style={{display:"flex",gap:10,marginBottom:16}}>
          {["monthly","yearly"].map(p=>(
            <button key={p} onClick={()=>setPlan(p)}
              style={{flex:1,padding:"14px 10px",borderRadius:16,border:`2px solid ${plan===p?accent:"transparent"}`,background:plan===p?(dark?"#2a1a0a":"#fdf0e4"):(dark?"#1a1a2e":"#f5ede4"),cursor:"pointer",textAlign:"center",transition:"all 0.2s",position:"relative"}}>
              {p==="yearly"&&<div style={{position:"absolute",top:-9,right:8,background:accent,color:"#fff",borderRadius:10,padding:"2px 8px",fontSize:9,fontWeight:700}}>{t.saveDiscount}</div>}
              <div style={{fontSize:11,color:sub,marginBottom:3}}>{p==="monthly"?t.monthly:t.yearly}</div>
              <div style={{fontSize:20,fontWeight:700,color:plan===p?accent:text,fontFamily:"'Playfair Display',serif"}}>
                {p==="monthly"?t.monthlyPrice:t.yearlyPrice}
              </div>
              <div style={{fontSize:10,color:sub}}>{p==="monthly"?t.monthlyPer:t.yearlyPer}</div>
            </button>
          ))}
        </div>
        <button onClick={()=>onCheckout(plan)} disabled={checkoutPending} style={{width:"100%",padding:"16px",borderRadius:16,border:"none",background:`linear-gradient(135deg, ${accent}, ${purple})`,color:"#fff",fontSize:15,fontWeight:700,cursor:checkoutPending?"wait":"pointer",fontFamily:"'DM Sans',sans-serif",marginBottom:8,boxShadow:"0 4px 20px rgba(201,135,78,0.4)",opacity:checkoutPending?0.7:1}}>
          💳 {checkoutPending?t.checkoutLoading:t.trialBtn}
        </button>
        {checkoutMessage&&<div role="alert" style={{textAlign:"center",fontSize:12,color:"#c0504a",marginBottom:10}}>{checkoutMessage}</div>}
        <div style={{textAlign:"center",fontSize:11,color:sub,marginBottom:12}}>{t.trialNote}</div>
        <div style={{display:"flex",justifyContent:"center",gap:20}}>
          <button onClick={onClose} style={{background:"transparent",border:"none",cursor:"pointer",fontSize:12,color:sub}}>{t.continueWithFree}</button>
          <button onClick={onUpgrade} style={{background:"transparent",border:"none",cursor:"pointer",fontSize:12,color:sub}}>{t.alreadyPro}</button>
        </div>
      </div>
    </div>
  );
}
function ProBadge({onClick, accent}) {
  return (
    <button onClick={onClick} style={{background:`linear-gradient(135deg,${accent},#7b4fd4)`,border:"none",borderRadius:8,padding:"2px 7px",fontSize:9,fontWeight:700,color:"#fff",cursor:"pointer",letterSpacing:0.5}}>
      PRO
    </button>
  );
}

function Sec({children, style={}, cardStyle}) {
  return <div style={{...cardStyle, padding:"16px", marginBottom:12, ...style}}>{children}</div>;
}

function Lbl({children, labelStyle}) {
  return <div style={labelStyle}>{children}</div>;
}

function LockedCard({label, icon, onUnlock, card, border, sub, accent}) {
  return (
    <div style={{background:card,borderRadius:16,padding:"20px",marginBottom:12,textAlign:"center",border:`2px dashed ${border}`,opacity:0.85}}>
      <div style={{fontSize:28,marginBottom:6,filter:"grayscale(0.5)"}}>{icon}</div>
      <div style={{fontSize:12,color:sub,marginBottom:10}}>{label}</div>
      <button onClick={onUnlock} style={{background:`linear-gradient(135deg,${accent},#7b4fd4)`,border:"none",borderRadius:12,padding:"8px 20px",color:"#fff",fontSize:12,fontWeight:600,cursor:"pointer"}}>
        👑 Pro
      </button>
    </div>
  );
}

// ─── MAIN APP ───────────────────────────────────────────────────
function AppContent() {
  const [lang, setLang] = useState(()=>LS.get("lang","fr"));
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [tab, setTab] = useState("home");
  const t = T[lang];

  const [isPro, setIsPro] = useState(()=>LS.get("isPro",false));
  const [showPaywall, setShowPaywall] = useState(false);
  const [showProSuccess, setShowProSuccess] = useState(false);
  const [checkoutPending, setCheckoutPending] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const openPaywall=()=>{setCheckoutMessage("");setShowPaywall(true);};
  const handleUpgrade=()=>{setIsPro(true);LS.set("isPro",true);setShowPaywall(false);};
  const handleDowngrade=()=>{setIsPro(false);LS.set("isPro",false);};

  // Détection automatique du retour Stripe après paiement
  useEffect(()=>{
    const params = new URLSearchParams(window.location.search);
    if(params.get("payment")==="success"){
      setIsPro(true);
      LS.set("isPro",true);
      setShowPaywall(false);
      setShowProSuccess(true);
    }
    if(params.has("payment")) window.history.replaceState({}, document.title, window.location.pathname);
  },[]);

  const [nightMode, setNightMode] = useState(()=>LS.get("nightMode",true));
  const [colorTheme, setColorTheme] = useState(()=>LS.get("colorTheme","abricot"));
  useEffect(()=>{LS.set("colorTheme",colorTheme);},[colorTheme]);
  const dark = isPro && nightMode;

  // Multi-baby (localStorage si déconnecté, Firestore + sync temps réel si connecté)
  const [babies, setBabies] = useBabiesSync([newBaby("b1")]);
  const [activeBabyId, setActiveBabyId] = useState(()=>LS.get("activeBabyId","b1"));
  const { user, loading: authLoading, authError, logout } = useAuth();
  const handleCheckout=async plan=>{
    if(!user){
      setCheckoutMessage(t.checkoutSignIn);
      return;
    }

    setCheckoutMessage("");
    setCheckoutPending(true);
    try{
      const createCheckoutSession=httpsCallable(getFunctions(),"createCheckoutSession");
      const {data}=await createCheckoutSession({plan});
      if(!data?.url) throw new Error("Checkout session URL missing");
      window.location.assign(data.url);
    }catch(error){
      console.error("Erreur lors de l'ouverture du paiement Stripe:",error);
      setCheckoutMessage(t.checkoutError);
    }finally{
      setCheckoutPending(false);
    }
  };
  const [skippedAuth, setSkippedAuth] = useState(()=>LS.get("skippedAuth",false));
  const [showBabyPicker, setShowBabyPicker] = useState(false);
  const [showAddBabyModal, setShowAddBabyModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [babyToDeleteId, setBabyToDeleteId] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [newBabyForm, setNewBabyForm] = useState({name:"",birthDate:"",birthWeight:"",gender:"neutral",avatar:"🌟"});

  const activeBaby = babies.find(b=>b.id===activeBabyId)||babies[0];
  useEffect(()=>{LS.set("activeBabyId",activeBabyId);},[activeBabyId]);
  useEffect(()=>{LS.set("lang",lang);},[lang]);
  useEffect(()=>{LS.set("nightMode",nightMode);},[nightMode]);

  const updateBaby=fn=>setBabies(p=>p.map(b=>b.id===activeBaby.id?fn(b):b));
  const {profile,feedings,sleeps,measures,meds,lastBreast}=activeBaby;
  const diapers=activeBaby.diapers||[];
  const teethCount=activeBaby.teethCount||0;
  const teethEvents=activeBaby.teethEvents||[];
  const foods=activeBaby.foods||[];
  const symptoms=activeBaby.symptoms||[];
  const vaccines=activeBaby.vaccines||[];
  const babyDays=getBabyAge(profile.birthDate);
  const cycleDur=getCycleDur(babyDays);

  // Feeding
  const [feedingType,setFeedingType]=useState("breast_left");
  useEffect(()=>{
    if(feedingActive)return;
    const todayStr=new Date().toDateString();
    const usedToday=new Set((feedings||[]).filter(f=>new Date(f.timestamp).toDateString()===todayStr).map(f=>f.type));
    if(usedToday.has("breast_left")&&usedToday.has("breast_right")){
      setFeedingType("bottle");
      return;
    }
    if(lastBreast==="breast_left"||lastBreast==="breast_right"){
      setFeedingType(lastBreast==="breast_left"?"breast_right":"breast_left");
    }
  },[lastBreast,activeBabyId,feedings]);
  const [feedingActive,setFeedingActive]=useState(false);
  const [feedingStart,setFeedingStart]=useState(null);
  const [feedingElapsed,setFeedingElapsed]=useState(0);
  const [showBottleModal,setShowBottleModal]=useState(false);
  const [bottleAmount,setBottleAmount]=useState("120");
  const [bottleDuration,setBottleDuration]=useState(null);

  // Sleep
  const [sleepActive,setSleepActive]=useState(false);
  const [sleepStart,setSleepStart]=useState(null);
  const [sleepElapsed,setSleepElapsed]=useState(0);
  const [sleepType,setSleepType]=useState("night");

  // Wellness (Pro)
  const [hydration,setHydration]=useState(()=>LS.get("hydration_today",{date:new Date().toDateString(),count:0}));
  const [mood,setMood]=useState(()=>LS.get("mood_today",{date:new Date().toDateString(),value:-1}));
  const [showMedModal,setShowMedModal]=useState(false);
  const [medForm,setMedForm]=useState({name:"",dose:"",time:"",note:""});
  const [editingMedId,setEditingMedId]=useState(null);
  const [showMeasureModal,setShowMeasureModal]=useState(false);
  const [measureForm,setMeasureForm]=useState({weight:"",height:""});
  const [editingMeasureId,setEditingMeasureId]=useState(null);
  const [alerts,setAlerts]=useState([]);
  const [notifEnabled,setNotifEnabled]=useState(()=>LS.get("notifEnabled",false));
  const notifiedRef=useRef({sleep:false,feeding:false});

  useEffect(()=>{setFeedingActive(false);setFeedingElapsed(0);setSleepActive(false);setSleepElapsed(0);},[activeBabyId]);

  const feedRef=useRef(null),sleepRef=useRef(null);
  useEffect(()=>{if(feedingActive){feedRef.current=setInterval(()=>setFeedingElapsed(Date.now()-feedingStart),1000);}else clearInterval(feedRef.current);return()=>clearInterval(feedRef.current);},[feedingActive,feedingStart]);
  useEffect(()=>{if(sleepActive){sleepRef.current=setInterval(()=>setSleepElapsed(Date.now()-sleepStart),1000);}else clearInterval(sleepRef.current);return()=>clearInterval(sleepRef.current);},[sleepActive,sleepStart]);

  useEffect(()=>{
    const today=new Date().toDateString();
    if(hydration.date!==today){const f={date:today,count:0};setHydration(f);LS.set("hydration_today",f);}
    if(mood.date!==today){const f={date:today,value:-1};setMood(f);LS.set("mood_today",f);}
  },[]);

  useEffect(()=>{
    const check=()=>{
      const a=[];
      const sleepAlert=sleepActive&&sleepStart&&(Date.now()-sleepStart)>4*3600*1000;
      const feedingAlert=!sleepActive&&feedings.length>0&&(Date.now()-feedings[0].timestamp)>3*3600*1000;
      if(sleepAlert)a.push(t.alertSleepLong);
      if(feedingAlert)a.push(t.alertFeedingLong);
      setAlerts(a);
      if(isPro&&notifEnabled&&typeof Notification!=="undefined"&&Notification.permission==="granted"){
        if(sleepAlert&&!notifiedRef.current.sleep)new Notification("Lunette",{body:t.alertSleepLong,icon:"🌙"});
        if(feedingAlert&&!notifiedRef.current.feeding)new Notification("Lunette",{body:t.alertFeedingLong,icon:"🤱"});
      }
      notifiedRef.current={sleep:sleepAlert,feeding:feedingAlert};
    };
    check();const i=setInterval(check,60000);return()=>clearInterval(i);
  },[sleepActive,sleepStart,feedings,t,isPro,notifEnabled]);
  useEffect(()=>{LS.set("notifEnabled",notifEnabled);},[notifEnabled]);
  const toggleNotifications=async()=>{
    if(!isPro){openPaywall();return;}
    if(!notifEnabled){
      if(typeof Notification!=="undefined"){
        const perm=await Notification.requestPermission();
        if(perm==="granted")setNotifEnabled(true);
      }
    }else{
      setNotifEnabled(false);
    }
  };

  // Actions
  const startFeeding=()=>{const n=Date.now();setFeedingStart(n);setFeedingElapsed(0);setFeedingActive(true);};
  const stopFeeding=()=>{
    const dur=Date.now()-feedingStart;
    if(feedingType==="bottle"){
      setBottleDuration(dur);
      setFeedingActive(false);
      setFeedingElapsed(0);
      setShowBottleModal(true);
      return;
    }
    updateBaby(b=>({...b,feedings:[{id:Date.now(),type:feedingType,duration:dur,timestamp:feedingStart},...b.feedings],lastBreast:feedingType}));
    setFeedingActive(false);setFeedingElapsed(0);
  };
  const addBottle=()=>{
    const dur=bottleDuration||null;
    updateBaby(b=>({...b,feedings:[{id:Date.now(),type:"bottle",amount:parseInt(bottleAmount)||120,duration:dur,timestamp:dur?Date.now()-dur:Date.now()},...b.feedings]}));
    setShowBottleModal(false);
    setBottleDuration(null);
  };
  const startSleep=()=>{const n=Date.now();setSleepStart(n);setSleepElapsed(0);setSleepActive(true);};
  const stopSleep=()=>{const dur=Date.now()-sleepStart;updateBaby(b=>({...b,sleeps:[{id:Date.now(),duration:dur,timestamp:sleepStart,type:sleepType},...b.sleeps]}));setSleepActive(false);setSleepElapsed(0);};
  const addGlass=()=>{const u={...hydration,count:Math.min(hydration.count+1,12)};setHydration(u);LS.set("hydration_today",u);};
  const removeGlass=()=>{const u={...hydration,count:Math.max(hydration.count-1,0)};setHydration(u);LS.set("hydration_today",u);};
  const setMoodVal=v=>{const u={...mood,value:v};setMood(u);LS.set("mood_today",u);};

  // Med add/edit
  const openAddMed=()=>{setMedForm({name:"",dose:"",time:"",note:""});setEditingMedId(null);setShowMedModal(true);};
  const openEditMed=(m)=>{setMedForm({name:m.name,dose:m.dose,time:m.time,note:m.note});setEditingMedId(m.id);setShowMedModal(true);};
  const saveMed=()=>{
    if(!medForm.name)return;
    if(editingMedId){
      updateBaby(b=>({...b,meds:b.meds.map(m=>m.id===editingMedId?{...m,...medForm}:m)}));
    } else {
      updateBaby(b=>({...b,meds:[{id:Date.now(),...medForm,timestamp:Date.now()},...b.meds]}));
    }
    setMedForm({name:"",dose:"",time:"",note:""});setEditingMedId(null);setShowMedModal(false);
  };

  // Measure add/edit
  const openAddMeasure=()=>{setMeasureForm({weight:"",height:""});setEditingMeasureId(null);setShowMeasureModal(true);};
  const openEditMeasure=(m)=>{setMeasureForm({weight:m.weight||"",height:m.height||""});setEditingMeasureId(m.id);setShowMeasureModal(true);};
  const saveMeasure=()=>{
    if(!measureForm.weight&&!measureForm.height)return;
    if(editingMeasureId){
      updateBaby(b=>({...b,measures:b.measures.map(m=>m.id===editingMeasureId?{...m,...measureForm}:m)}));
    } else {
      updateBaby(b=>({...b,measures:[{id:Date.now(),...measureForm,timestamp:Date.now()},...b.measures]}));
    }
    setMeasureForm({weight:"",height:""});setEditingMeasureId(null);setShowMeasureModal(false);
  };

  // Baby management
  const addNewBaby=()=>{const id="b"+Date.now();const baby={...newBaby(id),profile:{name:newBabyForm.name,birthDate:newBabyForm.birthDate,birthWeight:newBabyForm.birthWeight},gender:newBabyForm.gender,avatar:newBabyForm.avatar||"🌟"};setBabies(p=>[...p,baby]);setActiveBabyId(id);setNewBabyForm({name:"",birthDate:"",birthWeight:"",gender:"neutral",avatar:"🌟"});setShowAddBabyModal(false);};
  const requestDeleteBaby=(id)=>{setBabyToDeleteId(id);setShowDeleteConfirm(true);};
  const confirmDeleteBaby=()=>{
    if(babies.length<=1){setShowDeleteConfirm(false);setBabyToDeleteId(null);return;}
    const r=babies.filter(b=>b.id!==babyToDeleteId);
    setBabies(r);
    if(activeBabyId===babyToDeleteId) setActiveBabyId(r[0].id);
    setShowDeleteConfirm(false);setBabyToDeleteId(null);
  };
  const resetBabyData=()=>{
    updateBaby(b=>({...b,feedings:[],sleeps:[],measures:[],meds:[],diapers:[],teethCount:0,teethEvents:[],foods:[],symptoms:[],vaccines:[]}));
    setShowResetConfirm(false);
  };
  const addDiaper=(type)=>{updateBaby(b=>({...b,diapers:[{id:Date.now(),type,timestamp:Date.now()},...(b.diapers||[])]}));};
  const deleteDiaper=(id)=>{updateBaby(b=>({...b,diapers:(b.diapers||[]).filter(x=>x.id!==id)}));};

  // Health: dentition
  const setTeethCount=(n)=>{updateBaby(b=>({...b,teethCount:Math.max(0,Math.min(20,n))}));};
  const [teethSymptomSelection,setTeethSymptomSelection]=useState([]);
  const [showTeethModal,setShowTeethModal]=useState(false);
  const toggleTeethSymptom=(s)=>{setTeethSymptomSelection(p=>p.includes(s)?p.filter(x=>x!==s):[...p,s]);};
  const saveTeethEvent=()=>{
    updateBaby(b=>({...b,teethEvents:[{id:Date.now(),timestamp:Date.now(),symptoms:teethSymptomSelection},...(b.teethEvents||[])]}));
    setTeethSymptomSelection([]);setShowTeethModal(false);
  };
  const deleteTeethEvent=(id)=>{updateBaby(b=>({...b,teethEvents:(b.teethEvents||[]).filter(x=>x.id!==id)}));};

  // Health: solid foods
  const [foodNameInput,setFoodNameInput]=useState("");
  const addFood=(reaction)=>{
    if(!foodNameInput.trim())return;
    updateBaby(b=>({...b,foods:[{id:Date.now(),name:foodNameInput.trim(),reaction,timestamp:Date.now()},...(b.foods||[])]}));
    setFoodNameInput("");
  };
  const deleteFood=(id)=>{updateBaby(b=>({...b,foods:(b.foods||[]).filter(x=>x.id!==id)}));};

  // Health: symptoms (illness tracking)
  const addSymptom=(type)=>{updateBaby(b=>({...b,symptoms:[{id:Date.now(),type,timestamp:Date.now()},...(b.symptoms||[])]}));};
  const deleteSymptom=(id)=>{updateBaby(b=>({...b,symptoms:(b.symptoms||[]).filter(x=>x.id!==id)}));};

  // Health: vaccines
  const [showVaccineModal,setShowVaccineModal]=useState(false);
  const [vaccineForm,setVaccineForm]=useState({name:"",date:"",note:""});
  const [editingVaccineId,setEditingVaccineId]=useState(null);
  const openAddVaccine=()=>{setVaccineForm({name:"",date:"",note:""});setEditingVaccineId(null);setShowVaccineModal(true);};
  const openEditVaccine=(v)=>{setVaccineForm({name:v.name,date:v.date||"",note:v.note||""});setEditingVaccineId(v.id);setShowVaccineModal(true);};
  const saveVaccine=()=>{
    if(!vaccineForm.name)return;
    if(editingVaccineId){
      updateBaby(b=>({...b,vaccines:(b.vaccines||[]).map(v=>v.id===editingVaccineId?{...v,...vaccineForm}:v)}));
    }else{
      updateBaby(b=>({...b,vaccines:[{id:Date.now(),...vaccineForm,timestamp:Date.now()},...(b.vaccines||[])]}));
    }
    setVaccineForm({name:"",date:"",note:""});setEditingVaccineId(null);setShowVaccineModal(false);
  };
  const deleteVaccine=(id)=>{updateBaby(b=>({...b,vaccines:(b.vaccines||[]).filter(x=>x.id!==id)}));};

  // Backup export/import
  const [importMessage,setImportMessage]=useState(null);
  const fileInputRef=useRef(null);
  const downloadFile=(content,filename,mime)=>{
    const blob=new Blob([content],{type:mime});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url;a.download=filename;document.body.appendChild(a);a.click();
    document.body.removeChild(a);URL.revokeObjectURL(url);
  };
  const exportBackup=()=>{
    // On exclut les données de l'onglet Santé (dentition, aliments, symptômes, vaccins)
    const strippedBabies=babies.map(({teethCount,teethEvents,foods,symptoms,vaccines,...rest})=>rest);
    const data={babies:strippedBabies,activeBabyId,lang,isPro,exportedAt:new Date().toISOString(),version:3};
    downloadFile(JSON.stringify(data,null,2),`lunette-sauvegarde-${new Date().toISOString().slice(0,10)}.json`,"application/json");
  };
  const triggerImport=()=>fileInputRef.current?.click();
  const handleImportFile=(e)=>{
    const file=e.target.files?.[0];
    if(!file)return;
    const reader=new FileReader();
    reader.onload=(ev)=>{
      try{
        const parsed=JSON.parse(ev.target.result);
        if(!Array.isArray(parsed.babies)||!parsed.babies.every(b=>b&&typeof b==="object"&&b.id&&b.profile)){
          throw new Error("invalid");
        }
        if(window.confirm(t.importConfirm)){
          setBabies(parsed.babies);
          if(parsed.activeBabyId)setActiveBabyId(parsed.activeBabyId);
          setImportMessage({type:"success",text:t.importSuccess});
        }
      }catch{
        setImportMessage({type:"error",text:t.importError});
      }
      if(fileInputRef.current)fileInputRef.current.value="";
    };
    reader.readAsText(file);
  };
  const exportPDF=()=>{
    const babyName=activeBaby.profile.name||t.babyNumber;
    const esc=(v)=>String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    const section=(title,rows)=>{
      if(!rows||rows.length===0)return"";
      return `<h2>${esc(title)}</h2><table><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    };
    const html=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Lunette — ${esc(babyName)}</title>
      <style>
        body{font-family:'DM Sans',Arial,sans-serif;color:#2d1a0e;padding:24px;max-width:700px;margin:0 auto;}
        h1{font-family:Georgia,serif;font-style:italic;font-size:24px;margin-bottom:2px;}
        .sub{font-size:11px;color:#888;text-transform:uppercase;letter-spacing:1px;margin-bottom:18px;}
        .meta{font-size:13px;color:#444;margin-bottom:22px;line-height:1.6;}
        h2{font-size:13px;text-transform:uppercase;letter-spacing:1px;color:#c9874e;border-bottom:2px solid #f0e4d7;padding-bottom:5px;margin-top:26px;margin-bottom:8px;}
        table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:4px;}
        td{padding:5px 6px;border-bottom:1px solid #f0e4d7;vertical-align:top;}
        td:first-child{white-space:nowrap;color:#888;width:110px;}
        @media print{body{padding:0;}}
      </style></head><body>
      <h1>lunette</h1>
      <div class="sub">Export pour le pédiatre</div>
      <div class="meta">
        <strong>${esc(babyName)}</strong><br/>
        ${activeBaby.profile.birthDate?`Né(e) le ${esc(fmtDate(new Date(activeBaby.profile.birthDate).getTime()))}<br/>`:""}
        ${activeBaby.profile.birthWeight?`Poids de naissance : ${esc(activeBaby.profile.birthWeight)} g<br/>`:""}
        Document généré le ${esc(fmtDate(Date.now()))} à ${esc(fmtTime(Date.now()))}
      </div>
      ${section(t.growth,measures.map(m=>[fmtDate(m.timestamp),[m.weight?`${m.weight} g`:"",m.height?`${m.height} cm`:""].filter(Boolean).join(" — ")]))}
      ${section(t.meds,meds.map(m=>[`${fmtDate(m.timestamp)} ${m.time||fmtTime(m.timestamp)}`,[m.name,m.dose,m.note].filter(Boolean).join(" — ")]))}
      ${section(t.diapers,diapers.map(d=>[`${fmtDate(d.timestamp)} ${fmtTime(d.timestamp)}`,d.type==="pee"?t.pee:d.type==="poop"?t.poop:t.mixed]))}
      ${section(t.teethTitle,[[fmtDate(Date.now()),`${teethCount} dent(s)`],...teethEvents.map(ev=>[fmtDate(ev.timestamp),(ev.symptoms||[]).map(s=>teethSymptomLabel(s,t)).join(", ")])])}
      ${section(t.foodTitle,foods.map(f=>[fmtDate(f.timestamp),`${f.name} — ${f.reaction==="liked"?t.foodLiked:f.reaction==="allergy"?t.foodAllergy:t.foodDisliked}`]))}
      ${section(t.symptomsTitle,symptoms.map(s=>[`${fmtDate(s.timestamp)} ${fmtTime(s.timestamp)}`,symptomLabel(s.type,t)]))}
      ${section(t.vaccinesTitle,vaccines.map(v=>[v.date||fmtDate(v.timestamp),[v.name,v.note].filter(Boolean).join(" — ")]))}
      </body></html>`;
    const win=window.open("","_blank");
    if(!win){alert(t.exportCsvDesc);return;}
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload=()=>{win.focus();win.print();};
  };

  const openPrintWindow=(title,bodyHtml)=>{
    const html=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
      <style>
        body{font-family:'DM Sans',Arial,sans-serif;color:#2d1a0e;padding:24px;max-width:700px;margin:0 auto;}
        h1{font-family:Georgia,serif;font-style:italic;font-size:24px;margin-bottom:2px;}
        .sub{font-size:11px;color:#888;text-transform:uppercase;letter-spacing:1px;margin-bottom:18px;}
        .meta{font-size:13px;color:#444;margin-bottom:22px;line-height:1.6;}
        h2{font-size:13px;text-transform:uppercase;letter-spacing:1px;color:#c9874e;border-bottom:2px solid #f0e4d7;padding-bottom:5px;margin-top:26px;margin-bottom:8px;}
        table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:4px;}
        td{padding:5px 6px;border-bottom:1px solid #f0e4d7;vertical-align:top;}
        td:first-child{white-space:nowrap;color:#888;width:110px;}
        @media print{body{padding:0;}}
      </style></head><body>${bodyHtml}</body></html>`;
    const win=window.open("","_blank");
    if(!win){alert(t.exportCsvDesc);return;}
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload=()=>{win.focus();win.print();};
  };

  const exportBackupPDF=()=>{
    const esc=(v)=>String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    const section=(title,rows)=>{
      if(!rows||rows.length===0)return"";
      return `<h2>${esc(title)}</h2><table><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    };
    const durMin=ms=>Math.round((ms||0)/60000);
    babies.forEach((baby,i)=>{
      const name=baby.profile?.name||`${t.babyNumber} ${i+1}`;
      const feedLabel=(f)=>f.type==="bottle"?`${t.bottle} — ${f.amount||"?"} ${t.ml}`:(f.type==="breast_left"?t.breast_left:t.breast_right);
      const bodyHtml=`<h1>lunette</h1>
        <div class="sub">${esc(t.backupTitle)}</div>
        <div class="meta">
          <strong>${esc(name)}</strong><br/>
          ${baby.profile?.birthDate?`${esc(t.birthDate)} : ${esc(fmtDate(new Date(baby.profile.birthDate).getTime()))}<br/>`:""}
          ${baby.profile?.birthWeight?`${esc(t.birthWeight)} : ${esc(baby.profile.birthWeight)} g<br/>`:""}
        </div>
        ${section(t.feedingHistory,(baby.feedings||[]).map(f=>[`${fmtDate(f.timestamp)} ${fmtTime(f.timestamp)}`,`${feedLabel(f)}${f.duration?` — ${durMin(f.duration)} ${t.min}`:""}`]))}
        ${section(t.sleepHistory,(baby.sleeps||[]).map(s=>[`${fmtDate(s.timestamp)} ${fmtTime(s.timestamp)}`,`${s.type==="night"?t.sleepNight:t.sleepNap} — ${durMin(s.duration)} ${t.min}`]))}
        ${section(t.growth,(baby.measures||[]).map(m=>[fmtDate(m.timestamp),[m.weight?`${m.weight} g`:"",m.height?`${m.height} cm`:""].filter(Boolean).join(" — ")]))}
        ${section(t.meds,(baby.meds||[]).map(m=>[`${fmtDate(m.timestamp)} ${m.time||fmtTime(m.timestamp)}`,[m.name,m.dose,m.note].filter(Boolean).join(" — ")]))}
        ${section(t.diapers,(baby.diapers||[]).map(d=>[`${fmtDate(d.timestamp)} ${fmtTime(d.timestamp)}`,d.type==="pee"?t.pee:d.type==="poop"?t.poop:t.mixed]))}
        ${section(t.teethTitle,[[fmtDate(Date.now()),`${baby.teethCount||0} dent(s)`],...(baby.teethEvents||[]).map(ev=>[fmtDate(ev.timestamp),(ev.symptoms||[]).map(s=>teethSymptomLabel(s,t)).join(", ")])])}
        ${section(t.foodTitle,(baby.foods||[]).map(f=>[fmtDate(f.timestamp),`${f.name} — ${f.reaction==="liked"?t.foodLiked:f.reaction==="allergy"?t.foodAllergy:t.foodDisliked}`]))}
        ${section(t.symptomsTitle,(baby.symptoms||[]).map(s=>[`${fmtDate(s.timestamp)} ${fmtTime(s.timestamp)}`,symptomLabel(s.type,t)]))}
        ${section(t.vaccinesTitle,(baby.vaccines||[]).map(v=>[v.date||fmtDate(v.timestamp),[v.name,v.note].filter(Boolean).join(" — ")]))}`;
      // Ouverture décalée de chaque fenêtre pour éviter que le navigateur bloque les pop-ups groupés
      setTimeout(()=>openPrintWindow(`Lunette — ${esc(name)}`,bodyHtml),i*400);
    });
  };

  // Computed
  const today=new Date().toDateString();
  const todayFeedings=useMemo(()=>feedings.filter(f=>new Date(f.timestamp).toDateString()===today),[feedings,today]);
  const todaySleeps=useMemo(()=>sleeps.filter(s=>new Date(s.timestamp).toDateString()===today),[sleeps,today]);
  const totalSleepToday=todaySleeps.reduce((a,s)=>a+s.duration,0)+(sleepActive?sleepElapsed:0);
  const cycleProgress=sleepActive?((sleepElapsed%(cycleDur*60*1000))/(cycleDur*60*1000))*100:0;
  const currentCycles=sleepActive?Math.floor(sleepElapsed/(cycleDur*60*1000)):0;
  const ageBucket=getAgeBucket(babyDays||0);
  const bothBreastsToday=useMemo(()=>todayFeedings.some(f=>f.type==="breast_left")&&todayFeedings.some(f=>f.type==="breast_right"),[todayFeedings]);
  const activeBreastSide=(feedingActive&&(feedingType==="breast_left"||feedingType==="breast_right"))?feedingType:null;
  const nextBreastLabel=activeBreastSide
    ?(activeBreastSide==="breast_left"?t.breast_right:t.breast_left)
    :(bothBreastsToday?t.bottle:(lastBreast==="breast_left"?t.breast_right:t.breast_left));
  const nextBreastIcon=activeBreastSide
    ?(activeBreastSide==="breast_left"?"▶":"◀")
    :(bothBreastsToday?"🍼":(lastBreast==="breast_left"?"▶":"◀"));
  const displayFeedings=isPro?feedings:todayFeedings;
  const displaySleeps=isPro?sleeps:todaySleeps;
  const babyToDelete = babies.find(b=>b.id===babyToDeleteId);
  const todayDiapers=useMemo(()=>diapers.filter(d=>new Date(d.timestamp).toDateString()===today),[diapers,today]);
  const peeCount=useMemo(()=>todayDiapers.filter(d=>d.type==="pee"||d.type==="mixed").length,[todayDiapers]);
  const poopCount=useMemo(()=>todayDiapers.filter(d=>d.type==="poop"||d.type==="mixed").length,[todayDiapers]);
  const growthData=useMemo(()=>measures.slice().reverse().map(m=>({date:fmtDate(m.timestamp),weight:m.weight?Number(m.weight):null,height:m.height?Number(m.height):null,ts:m.timestamp})),[measures]);

  // Theme
  const dark2=dark;
  const bg=dark2?"#0d0d1a":"#fdf6f0";
  const card=dark2?"#1a1a2e":"#fff";
  const text=dark2?"#e8e0f0":"#2d1a0e";
  const sub=dark2?"#8080aa":"#b8957a";
  const colorThemeData=COLOR_THEMES[colorTheme]||COLOR_THEMES.abricot;
  const accent=colorThemeData.accent;
  const purple=colorThemeData.purple;
  const border=dark2?"#2a2a3e":"#f0e4d7";
  const green=colorThemeData.green;

  const S={
    app:{fontFamily:"'DM Sans',sans-serif",minHeight:"100vh",background:bg,color:text,transition:"background 0.4s,color 0.4s"},
    card:{background:card,borderRadius:20,boxShadow:dark2?"0 2px 16px rgba(0,0,0,0.4)":"0 2px 16px rgba(45,26,14,0.06)"},
    btn:(bg_,c="white",bd="none")=>({background:bg_,color:c,border:bd,borderRadius:50,padding:"13px 28px",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",transition:"all 0.2s"}),
    tag:(active,ac=accent)=>({padding:"8px 12px",borderRadius:20,border:`2px solid ${active?ac:border}`,background:active?"#fdf0e4":"transparent",color:active?ac:sub,fontSize:11,fontWeight:active?600:400,cursor:"pointer",transition:"all 0.2s"}),
    input:{width:"100%",padding:"11px 13px",borderRadius:12,border:`2px solid ${border}`,background:card,color:text,fontSize:14,fontFamily:"'DM Sans',sans-serif",outline:"none"},
    lbl:{fontSize:10,color:sub,letterSpacing:2,textTransform:"uppercase",marginBottom:7,display:"block"},
    row:{display:"flex",justifyContent:"space-between",alignItems:"center"},
  };

  // Attente de la réponse Firebase Auth (évite un flash de l'écran de connexion)
  // Un garde-fou dans AuthContext force authLoading à false après 6s max,
  // donc on ne reste jamais bloqué sur cet écran indéfiniment.
  if (authLoading) {
    return (
      <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#FDF6F0",fontFamily:"'DM Sans',sans-serif",color:"#2D1A0E",opacity:0.6,fontSize:13}}>
        lunette…
      </div>
    );
  }

  // Ni connecté, ni en mode local explicitement choisi -> proposer la connexion
  if (!user && !skippedAuth) {
    return (
      <AuthScreen
        onSkip={()=>{setSkippedAuth(true);LS.set("skippedAuth",true);}}
        authError={authError}
      />
    );
  }

  return (
    <div style={S.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Playfair+Display:ital,wght@0,400;0,700;1,400&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        .fade{animation:fadeIn 0.35s ease}
        @keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
        .pulse{animation:pulse 2.2s ease-in-out infinite}
        @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.03)}}
        .press:active{transform:scale(0.96)}
        @keyframes slideUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
        ::-webkit-scrollbar{width:3px}
        ::-webkit-scrollbar-thumb{background:${dark2?"#3a3a5a":"#e8c9a8"};border-radius:4px}
        input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none}
        input::placeholder{color:${sub};opacity:0.6}
        select{font-family:'DM Sans',sans-serif}
        .lw{max-width:480px !important;margin:0 auto !important;width:100%}
        @media (min-width:768px){
          .lw{max-width:640px !important}
          .lunette-grid3{gap:14px !important}
        }
        @media (min-width:1100px){
          .lw{max-width:760px !important}
        }
      `}</style>

      {/* HEADER */}
      <div style={{background:dark2?"#0a0a18":"#2d1a0e",padding:"11px 14px 10px",position:"sticky",top:0,zIndex:100}}>
       <div className="lw" style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"#f5e6d3",letterSpacing:2,fontStyle:"italic"}}>lunette</div>
            {isPro
              ? <div style={{background:"linear-gradient(135deg,#c9874e,#7b4fd4)",borderRadius:8,padding:"1px 7px",fontSize:9,fontWeight:700,color:"#fff",letterSpacing:1}}>PRO</div>
              : <button onClick={()=>openPaywall()} style={{background:"rgba(201,135,78,0.2)",border:"1px solid rgba(201,135,78,0.4)",borderRadius:8,padding:"1px 7px",fontSize:9,fontWeight:700,color:"#c9a882",cursor:"pointer",letterSpacing:1}}>FREE</button>
            }
          </div>
          <div style={{fontSize:9,color:"#c9a882",letterSpacing:2,textTransform:"uppercase"}}>{t.appSubtitle}</div>
        </div>
        <div style={{display:"flex",gap:6,alignItems:"center"}}>
          <button onClick={()=>setShowBabyPicker(v=>!v)} className="press" title={t.tipSwitchBaby}
            style={{background:dark2?"#1a1a30":"#3d2a1a",border:"none",borderRadius:20,padding:"6px 10px",color:"#f5e6d3",fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",gap:5,maxWidth:120}}>
            <span style={{fontSize:16}}>{activeBaby.avatar}</span>
            <span style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:50,fontSize:11}}>{activeBaby.profile.name||`${t.babyNumber} 1`}</span>
            {isPro&&babies.length>1&&<span style={{background:"rgba(201,135,78,0.3)",color:accent,borderRadius:8,padding:"0 4px",fontSize:9,fontWeight:700}}>{babies.length}</span>}
            <span style={{fontSize:8,opacity:0.6}}>▼</span>
          </button>
          <button onClick={()=>isPro?setNightMode(n=>!n):openPaywall()} title={dark2?t.tipNightModeOff:t.tipNightModeOn} style={{background:"transparent",border:`1px solid ${dark2?"#3a3a5a":"#4a3a2a"}`,borderRadius:16,padding:"4px 8px",color:"#c9a882",fontSize:11,cursor:"pointer",opacity:isPro?1:0.6}}>
            {dark2?"☀️":"🌙"}
          </button>
          <div style={{position:"relative"}}>
            <button onClick={()=>setShowLangPicker(!showLangPicker)} title={t.tipSelectLang} style={{background:dark2?"#1a1a30":"#3d2a1a",border:"none",borderRadius:16,padding:"5px 9px",color:"#f5e6d3",fontSize:11,cursor:"pointer"}}>
              {LANGS.find(l=>l.code===lang)?.flag}
            </button>
            {showLangPicker&&<>
              <div onClick={()=>setShowLangPicker(false)} style={{position:"fixed",inset:0,zIndex:150}}/>
              <div className="fade" style={{position:"absolute",top:"calc(100% + 6px)",right:0,background:card,borderRadius:16,boxShadow:"0 8px 32px rgba(0,0,0,0.2)",overflow:"hidden",zIndex:200,minWidth:150}}>
                {LANGS.map(l=>(
                  <button key={l.code} onClick={()=>{setLang(l.code);setShowLangPicker(false);}}
                    style={{display:"flex",alignItems:"center",gap:9,width:"100%",padding:"10px 14px",background:lang===l.code?(dark2?"#2a2a4a":"#fdf0e4"):"transparent",border:"none",cursor:"pointer",fontSize:12,color:text,fontFamily:"'DM Sans',sans-serif",fontWeight:lang===l.code?600:400}}>
                    <span style={{fontSize:16}}>{l.flag}</span>{l.label}{lang===l.code&&<span style={{marginLeft:"auto",color:accent}}>✓</span>}
                  </button>
                ))}
              </div>
            </>}
          </div>
          {user&&(
            <button onClick={()=>setShowLogoutConfirm(true)}
              style={{marginLeft:14,background:"transparent",border:`1px solid ${dark2?"#3a3a5a":"#4a3a2a"}`,borderRadius:16,padding:"5px 10px",color:"#c9a882",fontSize:11,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap"}}>
              {t.logoutBtn}
            </button>
          )}
        </div>
       </div>
      </div>

      {/* Baby picker */}
      {showBabyPicker&&<>
        <div onClick={()=>setShowBabyPicker(false)} style={{position:"fixed",inset:0,zIndex:150}}/>
        <div className="fade" style={{position:"fixed",top:52,left:10,right:10,background:card,borderRadius:16,boxShadow:"0 8px 32px rgba(0,0,0,0.25)",overflow:"hidden",zIndex:200,maxWidth:460,margin:"0 auto"}}>
          <div style={{padding:"10px 14px 8px",borderBottom:`1px solid ${border}`,fontSize:10,color:sub,letterSpacing:2,textTransform:"uppercase"}}>{t.myBabies}</div>
          {babies.map((b,i)=>{
            const days=getBabyAge(b.profile.birthDate);
            return(<div key={b.id} style={{display:"flex",alignItems:"center",borderBottom:`1px solid ${border}`,background:b.id===activeBabyId?(dark2?"#2a2a4a":"#fdf0e4"):"transparent"}}>
              <button onClick={()=>{setActiveBabyId(b.id);setShowBabyPicker(false);}}
                style={{display:"flex",alignItems:"center",gap:10,flex:1,padding:"11px 14px",background:"transparent",border:"none",cursor:"pointer"}}>
                <div style={{width:38,height:38,borderRadius:12,background:b.id===activeBabyId?accent:(dark2?"#2a2a4a":"#f5ece4"),display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>{b.avatar}</div>
                <div style={{flex:1,textAlign:"left"}}>
                  <div style={{fontSize:13,fontWeight:600,color:b.id===activeBabyId?accent:text}}>{b.profile.name||`${t.babyNumber} ${i+1}`}</div>
                  {days!==null&&<div style={{fontSize:10,color:sub}}>{getAgeLabel(days,t)}</div>}
                </div>
                {b.id===activeBabyId&&<span style={{color:accent}}>✓</span>}
              </button>
              {isPro&&babies.length>1&&(
                <button onClick={()=>requestDeleteBaby(b.id)} style={{background:"transparent",border:"none",cursor:"pointer",color:"#c0504a",fontSize:15,padding:"10px 14px"}}>🗑️</button>
              )}
            </div>);
          })}
          {isPro
            ? <button onClick={()=>{setShowBabyPicker(false);setShowAddBabyModal(true);}}
                style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"11px 14px",background:"transparent",border:"none",cursor:"pointer",color:accent,fontSize:12,fontWeight:600,fontFamily:"'DM Sans',sans-serif"}}>
                <div style={{width:38,height:38,borderRadius:12,border:`2px dashed ${accent}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>+</div>
                {t.addBaby}
              </button>
            : <button onClick={()=>{setShowBabyPicker(false);openPaywall();}}
                style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"11px 14px",background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:12,fontFamily:"'DM Sans',sans-serif"}}>
                <div style={{width:38,height:38,borderRadius:12,border:`2px dashed ${border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,color:sub}}>🔒</div>
                <span>{t.addBaby}</span> <span style={{marginLeft:4,background:"linear-gradient(135deg,#c9874e,#7b4fd4)",borderRadius:6,padding:"1px 6px",fontSize:9,color:"#fff",fontWeight:700}}>PRO</span>
              </button>
          }
        </div>
      </>}

      {/* Alerts */}
      {alerts.map((a,i)=><div key={i} style={{background:"#fff3cd",borderBottom:"1px solid #ffc107",padding:"7px 14px",fontSize:11,color:"#856404"}}>{a}</div>)}

      {/* Free banner */}
      {!isPro&&(
        <div onClick={()=>openPaywall()} style={{background:`linear-gradient(135deg,${accent}22,${purple}22)`,borderBottom:`1px solid ${accent}33`,padding:"8px 16px",display:"flex",alignItems:"center",justifyContent:"space-between",cursor:"pointer"}}>
          <div style={{fontSize:11,color:dark2?"#c8a882":accent,fontWeight:500}}>✨ {t.freeLimits}</div>
          <div style={{background:`linear-gradient(135deg,${accent},${purple})`,borderRadius:10,padding:"3px 10px",fontSize:10,fontWeight:700,color:"#fff"}}>{t.switchToProBtn} →</div>
        </div>
      )}

      {/* TAB NAV */}
      <div style={{display:"flex",background:dark2?"#0d0d1a":"#fff",borderBottom:`1px solid ${border}`,position:"sticky",top:isPro?52:84,zIndex:90}}>
       <div className="lw" style={{display:"flex"}}>
        {[{key:"home",icon:"🏠"},{key:"feeding",icon:"🤱"},{key:"sleep",icon:"🌙"},{key:"history",icon:"📋"},{key:"health",icon:"🩺"},{key:"baby",icon:"👶"}].map(({key,icon})=>(
          <button key={key} onClick={()=>setTab(key)}
            style={{flex:1,padding:"10px 2px",border:"none",background:"transparent",cursor:"pointer",fontSize:10,fontFamily:"'DM Sans',sans-serif",fontWeight:tab===key?600:400,color:tab===key?accent:sub,borderBottom:`2px solid ${tab===key?accent:"transparent"}`,transition:"all 0.2s",whiteSpace:"nowrap"}}>
            {icon}<br/>{key==="health"?t.health:T[lang].tabs[["home","feeding","sleep","history","baby"].indexOf(key)]}
          </button>
        ))}
       </div>
      </div>

      <div className="lw" style={{padding:"13px 13px 100px"}}>

        {/* HOME */}
        {tab==="home"&&<div className="fade">
          <Sec cardStyle={S.card} style={{display:"flex",alignItems:"center",gap:12,marginBottom:12}}>
            <div style={{width:50,height:50,borderRadius:16,background:dark2?"#2a2a4a":"#fdf0e4",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0}}>{activeBaby.avatar}</div>
            <div style={{flex:1}}>
              <div style={{fontSize:17,fontWeight:700,fontFamily:"'Playfair Display',serif"}}>{activeBaby.profile.name||`${t.babyNumber} 1`}</div>
              {babyDays!==null&&<div style={{fontSize:11,color:sub}}>{getAgeLabel(babyDays,t)}</div>}
            </div>
            {!isPro&&<ProBadge onClick={()=>openPaywall()} accent={accent}/>}
          </Sec>

          <div className="lunette-grid3" style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:9,marginBottom:12}}>
            {[
              {label:t.totalFeedings,value:todayFeedings.length,color:accent,icon:"🤱"},
              {label:t.totalSleepTime,value:fmtDur(totalSleepToday,t),color:purple,icon:"🌙"},
              {label:t.hydration,value:isPro?`${hydration.count}/8`:"—",color:green,icon:"💧",pro:true},
            ].map(s=>(
              <div key={s.label} style={{...S.card,padding:"12px 8px",textAlign:"center",cursor:s.pro&&!isPro?"pointer":"default"}}
                onClick={s.pro&&!isPro?()=>openPaywall():undefined}>
                <div style={{fontSize:18,marginBottom:3,filter:s.pro&&!isPro?"grayscale(1)":"none"}}>{s.icon}</div>
                <div style={{fontSize:16,fontWeight:700,color:s.pro&&!isPro?sub:s.color,fontFamily:"'Playfair Display',serif"}}>{s.value}</div>
                <div style={{fontSize:8,color:sub,letterSpacing:0.8,textTransform:"uppercase",marginTop:2,lineHeight:1.3}}>{s.label}</div>
                {s.pro&&!isPro&&<div style={{fontSize:8,color:accent,marginTop:2}}>PRO</div>}
              </div>
            ))}
          </div>

          {isPro&&(feedings.some(f=>f.type!=="bottle")||activeBreastSide)&&(
            <Sec cardStyle={S.card}>
              <div style={S.row}>
                <div><Lbl labelStyle={S.lbl}>{t.feedingTip}</Lbl><div style={{fontSize:15,fontWeight:700,color:accent}}>{nextBreastLabel}</div></div>
                <div style={{fontSize:28}}>{nextBreastIcon}</div>
              </div>
            </Sec>
          )}

          <Sec cardStyle={S.card}>
            <Lbl labelStyle={S.lbl}>{t.summaryToday}</Lbl>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              <button onClick={()=>{setTab("feeding");if(!feedingActive)startFeeding();}} className="press"
                style={{...S.btn(feedingActive?"#e74c3c":accent),fontSize:12,padding:"10px 16px"}}>
                {feedingActive?`⏱ ${String(Math.floor(feedingElapsed/60000)).padStart(2,"0")}:${String(Math.floor((feedingElapsed%60000)/1000)).padStart(2,"0")}`:`🤱 ${t.startFeeding}`}
              </button>
              <button onClick={()=>{setTab("sleep");if(!sleepActive)startSleep();}} className="press"
                style={{...S.btn(sleepActive?purple:dark2?"#2a2a4a":"#2d1a0e"),fontSize:12,padding:"10px 16px"}}>
                {sleepActive?`🌙 ${fmtDur(sleepElapsed,t)}`:`🌙 ${t.startSleep}`}
              </button>
            </div>
          </Sec>

          {isPro?(
            <Sec cardStyle={S.card}>
              <Lbl labelStyle={S.lbl}>{t.mood}</Lbl>
              <div style={{display:"flex",gap:5,justifyContent:"space-between"}}>
                {t.moodLabel.map((lbl,i)=>(
                  <button key={i} onClick={()=>setMoodVal(i)} style={{flex:1,padding:"8px 2px",borderRadius:12,border:`2px solid ${mood.value===i?accent:border}`,background:mood.value===i?"#fdf0e4":"transparent",cursor:"pointer",fontSize:17,transition:"all 0.2s"}}>
                    {lbl.split(" ").pop()}
                  </button>
                ))}
              </div>
              {mood.value>=0&&<div style={{fontSize:10,color:sub,marginTop:5,textAlign:"center"}}>{t.moodLabel[mood.value]}</div>}
            </Sec>
          ):(
            <div onClick={()=>openPaywall()} style={{cursor:"pointer"}}>
              <LockedCard label={t.mood} icon="😊" onUnlock={()=>openPaywall()} card={card} border={border} sub={sub} accent={accent}/>
            </div>
          )}

          {isPro?(
            <Sec cardStyle={S.card}>
              <Lbl labelStyle={S.lbl}>{t.diapers}</Lbl>
              <div style={{display:"flex",gap:7,marginBottom:9}}>
                <button onClick={()=>addDiaper("pee")} className="press" style={{...S.btn("#5ba3d0"),fontSize:12,flex:1,padding:"10px 6px"}}>💧 {t.pee}</button>
                <button onClick={()=>addDiaper("poop")} className="press" style={{...S.btn("#a87850"),fontSize:12,flex:1,padding:"10px 6px"}}>💩 {t.poop}</button>
                <button onClick={()=>addDiaper("mixed")} className="press" style={{...S.btn(dark2?"#2a2a4a":"#2d1a0e"),fontSize:12,flex:1,padding:"10px 6px"}}>💧💩 {t.mixed}</button>
              </div>
              <div style={{fontSize:11,color:sub,textAlign:"center"}}>{t.summaryToday} · 💧 {peeCount} · 💩 {poopCount}</div>
            </Sec>
          ):(
            <div onClick={()=>openPaywall()} style={{cursor:"pointer"}}>
              <LockedCard label={t.diapers} icon="🧷" onUnlock={()=>openPaywall()} card={card} border={border} sub={sub} accent={accent}/>
            </div>
          )}

          {isPro&&t.tips[ageBucket]?.length>0&&(
            <Sec cardStyle={S.card} style={{background:dark2?"#1a1a3a":"#f4f0ff",border:`1px solid ${dark2?"#3a3a6a":"#e0d4f8"}`}}>
              <Lbl labelStyle={S.lbl}>{t.tipsTitle} ({getAgeLabel(babyDays||0,t)})</Lbl>
              {t.tips[ageBucket].map((tip,i)=>(
                <div key={i} style={{fontSize:11,color:dark2?"#c0b0e8":"#6a5a8a",padding:"5px 0",borderBottom:i<t.tips[ageBucket].length-1?`1px solid ${dark2?"#2a2a5a":"#ece4f8"}`:"none",display:"flex",gap:7}}>
                  <span>💡</span><span>{tip}</span>
                </div>
              ))}
            </Sec>
          )}

          {isPro&&t.feedingTips[ageBucket]?.length>0&&(
            <Sec cardStyle={S.card} style={{background:dark2?"#15241f":"#f0faf6",border:`1px solid ${dark2?"#1f3a30":"#cce9dc"}`}}>
              <Lbl labelStyle={S.lbl}>{t.alimentTitle} ({getAgeLabel(babyDays||0,t)})</Lbl>
              {t.feedingTips[ageBucket].map((tip,i)=>(
                <div key={i} style={{fontSize:11,color:dark2?"#9bd4bf":"#3a7a63",padding:"5px 0",borderBottom:i<t.feedingTips[ageBucket].length-1?`1px solid ${dark2?"#1f3a30":"#dff0e8"}`:"none",display:"flex",gap:7}}>
                  <span>🥄</span><span>{tip}</span>
                </div>
              ))}
            </Sec>
          )}
        </div>}

        {/* FEEDING */}
        {tab==="feeding"&&<div className="fade">
          <Sec cardStyle={S.card}>
            <Lbl labelStyle={S.lbl}>{t.selectType}</Lbl>
            <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
              {["breast_left","breast_right","bottle"].map(type=>(
                <button key={type} onClick={()=>{if(!feedingActive)setFeedingType(type);}} style={S.tag(feedingType===type)}>
                  {type==="bottle"?"🍼 ":type==="breast_left"?"◀ ":"▶ "}{t[type]}
                </button>
              ))}
            </div>
          </Sec>

          <div style={{...S.card,padding:"24px 18px",marginBottom:12,background:feedingActive?(dark2?"#1a0a05":"#2d1a0e"):card,textAlign:"center",transition:"all 0.4s"}}>
            {feedingActive&&<div style={{fontSize:10,color:"#c9a882",letterSpacing:3,textTransform:"uppercase",marginBottom:10}} className="pulse">● {t.feedingActive}</div>}
            <div style={{fontSize:56,fontWeight:300,color:feedingActive?"#f5e6d3":text,letterSpacing:-2,fontFamily:"'Playfair Display',serif",marginBottom:4}}>
              {String(Math.floor(feedingElapsed/60000)).padStart(2,"0")}:{String(Math.floor((feedingElapsed%60000)/1000)).padStart(2,"0")}
            </div>
            <div style={{fontSize:10,color:feedingActive?"#c9a882":sub,marginBottom:20}}>{t.duration}</div>
            <button onClick={feedingActive?stopFeeding:startFeeding} className="press" style={S.btn(feedingActive?"#c9874e":dark2?"#3a2a1a":"#2d1a0e")}>{feedingActive?t.stopFeeding:t.startFeeding}</button>
            {feedingType==="bottle"&&!feedingActive&&(
              <div style={{marginTop:12}}>
                <button onClick={()=>{setBottleDuration(null);setShowBottleModal(true);}} style={{background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:11,textDecoration:"underline"}}>
                  + {t.addBottleNoTimer}
                </button>
              </div>
            )}
          </div>

          {isPro&&(feedings.some(f=>f.type!=="bottle")||activeBreastSide)&&(
            <div style={{background:dark2?"#1a1a2e":"#fff8f2",border:`1px solid ${dark2?"#2a2a4a":"#f0dcc8"}`,borderRadius:12,padding:"9px 13px",marginBottom:12,fontSize:11,color:sub,display:"flex",alignItems:"center",gap:7}}>
              💡 {t.feedingTip} <strong style={{color:accent}}>{nextBreastLabel}</strong>
            </div>
          )}

          {feedings.length>0&&<Sec cardStyle={S.card}>
            <Lbl labelStyle={S.lbl}>{t.lastFeeding}</Lbl>
            {displayFeedings.slice(0,5).map((f,i)=>(
              <div key={f.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:i<Math.min(displayFeedings.length,5)-1?`1px solid ${border}`:"none"}}>
                <div style={{display:"flex",alignItems:"center",gap:9}}>
                  <div style={{width:30,height:30,borderRadius:9,background:dark2?"#2a2a4a":"#fdf0e4",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13}}>{f.type==="bottle"?"🍼":f.type==="breast_left"?"◀":"▶"}</div>
                  <div><div style={{fontSize:12,fontWeight:500}}>{t[f.type]}</div><div style={{fontSize:10,color:sub}}>{fmtTime(f.timestamp)}</div></div>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:7}}>
                  <div style={{fontSize:12,fontWeight:600,color:accent}}>{f.type==="bottle"?`${f.amount} ${t.ml}${f.duration?` · ${fmtDur(f.duration,t)}`:""}`:fmtDur(f.duration,t)}</div>
                  <button onClick={()=>updateBaby(b=>({...b,feedings:b.feedings.filter(x=>x.id!==f.id)}))} style={{background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:12}}>✕</button>
                </div>
              </div>
            ))}
            {!isPro&&feedings.length>todayFeedings.length&&(
              <button onClick={()=>openPaywall()} style={{width:"100%",marginTop:10,padding:"9px",borderRadius:10,border:`2px dashed ${accent}`,background:"transparent",color:accent,fontSize:11,fontWeight:600,cursor:"pointer"}}>
                📅 {t.historyLocked} — Pro
              </button>
            )}
          </Sec>}
        </div>}

        {/* SLEEP */}
        {tab==="sleep"&&<div className="fade">
          <Sec cardStyle={S.card}>
            <Lbl labelStyle={S.lbl}>{t.typeLabel}</Lbl>
            <div style={{display:"flex",gap:8}}>
              {["night","nap"].map(type=>(
                <button key={type} onClick={()=>{if(!sleepActive)setSleepType(type);}} style={S.tag(sleepType===type)}>
                  {type==="night"?"🌙 ":"☀️ "}{t[type==="night"?"sleepNight":"sleepNap"]}
                </button>
              ))}
            </div>
          </Sec>

          <div style={{...S.card,background:sleepActive?(dark2?"#0d0820":"#1a1030"):card,borderRadius:22,padding:"24px 18px 20px",marginBottom:12,textAlign:"center",transition:"all 0.5s",position:"relative",overflow:"hidden"}}>
            {sleepActive&&<div style={{position:"absolute",inset:0,background:"radial-gradient(ellipse at 50% 20%,rgba(120,80,200,0.12) 0%,transparent 70%)",pointerEvents:"none"}}/>}
            <div style={{fontSize:38,marginBottom:5}} className={sleepActive?"pulse":""}>{sleepActive?"🌙":"☀️"}</div>
            <div style={{fontSize:13,fontWeight:600,color:sleepActive?"#c8b8f0":text,marginBottom:12}}>{sleepActive?t.babySleeping:t.babyAwake}</div>
            {sleepActive&&(
              <>
                <div style={{fontSize:48,fontWeight:300,color:"#f0eaff",letterSpacing:-2,fontFamily:"'Playfair Display',serif"}}>
                  {String(Math.floor(sleepElapsed/3600000)).padStart(2,"0")}:{String(Math.floor((sleepElapsed%3600000)/60000)).padStart(2,"0")}:{String(Math.floor((sleepElapsed%60000)/1000)).padStart(2,"0")}
                </div>
                <div style={{margin:"12px 0 16px"}}>
                  <div style={{fontSize:9,color:"#9080b8",letterSpacing:2,textTransform:"uppercase",marginBottom:5}}>{t.cycles} ({Math.round(cycleDur)} {t.min})</div>
                  <div style={{background:"rgba(255,255,255,0.1)",borderRadius:50,height:5,overflow:"hidden"}}>
                    <div style={{background:"linear-gradient(90deg,#9b59b6,#c39bd3)",width:`${cycleProgress}%`,height:"100%",borderRadius:50,transition:"width 1s linear"}}/>
                  </div>
                  <div style={{fontSize:10,color:"#9080b8",marginTop:4}}>{currentCycles} {t.cycles} · {Math.round(cycleProgress)}%</div>
                </div>
              </>
            )}
            <button onClick={sleepActive?stopSleep:startSleep} className="press" style={S.btn(sleepActive?purple:dark2?"#2a2a4a":"#2d1a0e")}>
              {sleepActive?t.stopSleep:t.startSleep}
            </button>
          </div>

          <div style={{background:dark2?"#1a1a3a":"#f4f0ff",border:`1px solid ${dark2?"#3a3a6a":"#e0d4f8"}`,borderRadius:12,padding:"9px 13px",marginBottom:12,fontSize:11,color:dark2?"#9080b8":"#6a5a8a",display:"flex",alignItems:"center",gap:7}}>
            💡 {t.cycleInfo}
          </div>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
            {[{label:t.totalSleepTime,value:fmtDur(totalSleepToday,t),color:purple},{label:t.cycles,value:Math.floor(totalSleepToday/(cycleDur*60*1000))||"—",color:green}].map(s=>(
              <div key={s.label} style={{...S.card,padding:"13px"}}><div style={{fontSize:9,color:sub,letterSpacing:1.5,textTransform:"uppercase",marginBottom:5}}>{s.label}</div><div style={{fontSize:22,fontWeight:700,color:s.color,fontFamily:"'Playfair Display',serif"}}>{s.value}</div></div>
            ))}
          </div>

          {sleeps.length>0&&<Sec cardStyle={S.card}>
            <Lbl labelStyle={S.lbl}>{t.lastSleep}</Lbl>
            {displaySleeps.slice(0,5).map((s,i)=>{
              const cyc=Math.floor(s.duration/(cycleDur*60*1000));
              const q=s.duration>2*3600*1000?t.goodSleep:s.duration>45*60*1000?t.deepSleep:t.lightSleep;
              return(
                <div key={s.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:i<Math.min(displaySleeps.length,5)-1?`1px solid ${border}`:"none"}}>
                  <div style={{display:"flex",alignItems:"center",gap:9}}>
                    <div style={{width:30,height:30,borderRadius:9,background:dark2?"#2a1a4a":"#f4f0ff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13}}>{s.type==="nap"?"☀️":"🌙"}</div>
                    <div><div style={{fontSize:12,fontWeight:500}}>{fmtTime(s.timestamp)} · {s.type==="nap"?t.sleepNap:t.sleepNight}</div><div style={{fontSize:10,color:sub}}>{q} · {cyc} {t.cycles}</div></div>
                  </div>
                  <div style={{display:"flex",alignItems:"center",gap:7}}>
                    <div style={{fontSize:12,fontWeight:600,color:purple}}>{fmtDur(s.duration,t)}</div>
                    <button onClick={()=>updateBaby(b=>({...b,sleeps:b.sleeps.filter(x=>x.id!==s.id)}))} style={{background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:12}}>✕</button>
                  </div>
                </div>
              );
            })}
            {!isPro&&sleeps.length>todaySleeps.length&&(
              <button onClick={()=>openPaywall()} style={{width:"100%",marginTop:10,padding:"9px",borderRadius:10,border:`2px dashed ${accent}`,background:"transparent",color:accent,fontSize:11,fontWeight:600,cursor:"pointer"}}>
                📅 {t.historyLocked} — Pro
              </button>
            )}
          </Sec>}
        </div>}

        {/* HISTORY */}
        {tab==="history"&&<div className="fade">
          <div className="lunette-grid3" style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:9,marginBottom:12}}>
            {[{label:t.totalFeedings,value:todayFeedings.length,color:accent,icon:"🤱"},{label:t.totalSleepTime,value:fmtDur(totalSleepToday,t),color:purple,icon:"🌙"},{label:t.cycles,value:Math.floor(totalSleepToday/(cycleDur*60*1000))||"—",color:green,icon:"♾️"}].map(s=>(
              <div key={s.label} style={{...S.card,padding:"12px 8px",textAlign:"center"}}>
                <div style={{fontSize:18,marginBottom:3}}>{s.icon}</div>
                <div style={{fontSize:16,fontWeight:700,color:s.color,fontFamily:"'Playfair Display',serif"}}>{s.value}</div>
                <div style={{fontSize:8,color:sub,letterSpacing:0.8,textTransform:"uppercase",marginTop:2,lineHeight:1.3}}>{s.label}</div>
              </div>
            ))}
          </div>

          {!isPro&&(
            <div onClick={()=>openPaywall()} style={{cursor:"pointer",background:`linear-gradient(135deg,${accent}15,${purple}15)`,border:`1px solid ${accent}33`,borderRadius:14,padding:"14px",marginBottom:14,textAlign:"center"}}>
              <div style={{fontSize:24,marginBottom:6}}>📅</div>
              <div style={{fontSize:13,fontWeight:600,color:accent,marginBottom:4}}>{t.historyLocked}</div>
              <div style={{background:`linear-gradient(135deg,${accent},${purple})`,borderRadius:10,padding:"6px 16px",fontSize:12,fontWeight:700,color:"#fff",display:"inline-block"}}>👑 {t.switchToProBtn}</div>
            </div>
          )}

          <div style={{marginBottom:14}}>
            <div style={{fontSize:12,fontWeight:600,color:text,marginBottom:9,display:"flex",alignItems:"center",gap:6}}>
              🤱 {t.feedingHistory}
              <span style={{marginLeft:"auto",background:dark2?"#2a1a0a":"#fdf0e4",color:accent,borderRadius:8,padding:"1px 7px",fontSize:10}}>{displayFeedings.length}</span>
            </div>
            {displayFeedings.length===0?<div style={{textAlign:"center",padding:"16px",color:sub,fontSize:12}}>{t.noHistory}</div>:(
              <div style={{...S.card,overflow:"hidden"}}>
                {displayFeedings.map((f,i)=>(
                  <div key={f.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 13px",borderBottom:i<displayFeedings.length-1?`1px solid ${border}`:"none"}}>
                    <div style={{display:"flex",alignItems:"center",gap:9}}>
                      <div style={{width:30,height:30,borderRadius:9,background:dark2?"#2a2a4a":"#fdf0e4",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13}}>{f.type==="bottle"?"🍼":f.type==="breast_left"?"◀":"▶"}</div>
                      <div><div style={{fontSize:12,fontWeight:500}}>{t[f.type]}</div><div style={{fontSize:10,color:sub}}>{fmtDate(f.timestamp)} {fmtTime(f.timestamp)}</div></div>
                    </div>
                    <div style={{display:"flex",alignItems:"center",gap:7}}>
                      <div style={{fontSize:12,fontWeight:600,color:accent}}>{f.type==="bottle"?`${f.amount} ${t.ml}${f.duration?` · ${fmtDur(f.duration,t)}`:""}`:fmtDur(f.duration,t)}</div>
                      <button onClick={()=>updateBaby(b=>({...b,feedings:b.feedings.filter(x=>x.id!==f.id)}))} style={{background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:11}}>✕</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div style={{fontSize:12,fontWeight:600,color:text,marginBottom:9,display:"flex",alignItems:"center",gap:6}}>
              🌙 {t.sleepHistory}
              <span style={{marginLeft:"auto",background:dark2?"#1a1a3a":"#f4f0ff",color:purple,borderRadius:8,padding:"1px 7px",fontSize:10}}>{displaySleeps.length}</span>
            </div>
            {displaySleeps.length===0?<div style={{textAlign:"center",padding:"16px",color:sub,fontSize:12}}>{t.noHistory}</div>:(
              <div style={{...S.card,overflow:"hidden"}}>
                {displaySleeps.map((s,i)=>{
                  const cyc=Math.floor(s.duration/(cycleDur*60*1000));
                  return(
                    <div key={s.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 13px",borderBottom:i<displaySleeps.length-1?`1px solid ${border}`:"none"}}>
                      <div style={{display:"flex",alignItems:"center",gap:9}}>
                        <div style={{width:30,height:30,borderRadius:9,background:dark2?"#2a1a4a":"#f4f0ff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13}}>{s.type==="nap"?"☀️":"🌙"}</div>
                        <div><div style={{fontSize:12,fontWeight:500}}>{s.type==="nap"?t.sleepNap:t.sleepNight} · {fmtTime(s.timestamp)}</div><div style={{fontSize:10,color:sub}}>{cyc} {t.cycles} · {fmtDate(s.timestamp)}</div></div>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:7}}>
                        <div style={{fontSize:12,fontWeight:600,color:purple}}>{fmtDur(s.duration,t)}</div>
                        <button onClick={()=>updateBaby(b=>({...b,sleeps:b.sleeps.filter(x=>x.id!==s.id)}))} style={{background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:11}}>✕</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {isPro&&(
            <div style={{marginTop:14}}>
              <div style={{fontSize:12,fontWeight:600,color:text,marginBottom:9,display:"flex",alignItems:"center",gap:6}}>
                🧷 {t.diapers}
                <span style={{marginLeft:"auto",background:dark2?"#1a2a1a":"#f0faf0",color:"#5ba3d0",borderRadius:8,padding:"1px 7px",fontSize:10}}>{diapers.length}</span>
              </div>
              {diapers.length===0?<div style={{textAlign:"center",padding:"16px",color:sub,fontSize:12}}>{t.noDiapers}</div>:(
                <div style={{...S.card,overflow:"hidden"}}>
                  {diapers.map((d,i)=>(
                    <div key={d.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 13px",borderBottom:i<diapers.length-1?`1px solid ${border}`:"none"}}>
                      <div style={{display:"flex",alignItems:"center",gap:9}}>
                        <div style={{width:30,height:30,borderRadius:9,background:dark2?"#1a2a3a":"#eaf4fb",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13}}>{d.type==="pee"?"💧":d.type==="poop"?"💩":"💧💩"}</div>
                        <div><div style={{fontSize:12,fontWeight:500}}>{d.type==="pee"?t.pee:d.type==="poop"?t.poop:t.mixed}</div><div style={{fontSize:10,color:sub}}>{fmtDate(d.timestamp)} {fmtTime(d.timestamp)}</div></div>
                      </div>
                      <button onClick={()=>deleteDiaper(d.id)} style={{background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:11}}>✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>}

        {/* HEALTH TAB */}
        {tab==="health"&&<div className="fade">
          {isPro?(
            <Sec cardStyle={S.card}>
              <Lbl labelStyle={S.lbl}>{t.teethTitle}</Lbl>
              <div style={{marginBottom:14}}>
                <div style={{fontSize:10,color:sub,marginBottom:6}}>{t.teethCountLabel}</div>
                <Stepper value={String(teethCount)} onChange={v=>setTeethCount(parseInt(v)||0)} step={1} min={0} max={20} S={S} border={border} card={card} text={text}/>
              </div>
              <div style={{...S.row,marginBottom:10}}>
                <div style={{fontSize:11,fontWeight:600,color:text}}>{t.teethEpisodesTitle}</div>
                <button onClick={()=>setShowTeethModal(true)} style={{...S.btn(accent),fontSize:10,padding:"5px 11px"}}>+ {t.addTeethEpisode}</button>
              </div>
              {teethEvents.length===0?<div style={{textAlign:"center",padding:"10px",color:sub,fontSize:11}}>{t.noTeethEpisodes}</div>:
                teethEvents.slice(0,5).map((ev,i)=>(
                  <div key={ev.id} style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",padding:"6px 0",borderBottom:i<Math.min(teethEvents.length,5)-1?`1px solid ${border}`:"none"}}>
                    <div>
                      <div style={{fontSize:12,fontWeight:500}}>{fmtDate(ev.timestamp)}</div>
                      {ev.symptoms?.length>0&&<div style={{fontSize:10,color:sub}}>{ev.symptoms.map(s=>teethSymptomLabel(s,t)).join(", ")}</div>}
                    </div>
                    <button onClick={()=>deleteTeethEvent(ev.id)} style={{background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:11}}>✕</button>
                  </div>
                ))}
            </Sec>
          ):<div onClick={()=>openPaywall()}><LockedCard label={t.teethTitle} icon="🦷" onUnlock={()=>openPaywall()} card={card} border={border} sub={sub} accent={accent}/></div>}

          {isPro?(
            <Sec cardStyle={S.card}>
              <Lbl labelStyle={S.lbl}>{t.foodTitle}</Lbl>
              <input type="text" style={{...S.input,marginBottom:9}} placeholder={t.foodNamePlaceholder} value={foodNameInput} onChange={e=>setFoodNameInput(e.target.value)}/>
              <div style={{display:"flex",gap:7,marginBottom:11}}>
                <button onClick={()=>addFood("liked")} style={{...S.btn(green),fontSize:11,flex:1,padding:"9px 4px"}}>👍 {t.foodLiked}</button>
                <button onClick={()=>addFood("allergy")} style={{...S.btn("#c0504a"),fontSize:11,flex:1,padding:"9px 4px"}}>⚠️ {t.foodAllergy}</button>
                <button onClick={()=>addFood("disliked")} style={{...S.btn("transparent",sub,`2px solid ${border}`),fontSize:11,flex:1,padding:"9px 4px"}}>👎 {t.foodDisliked}</button>
              </div>
              {foods.length===0?<div style={{textAlign:"center",padding:"10px",color:sub,fontSize:11}}>{t.noFoods}</div>:
                foods.slice(0,6).map((f,i)=>(
                  <div key={f.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:i<Math.min(foods.length,6)-1?`1px solid ${border}`:"none"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <span style={{fontSize:14}}>{f.reaction==="liked"?"👍":f.reaction==="allergy"?"⚠️":"👎"}</span>
                      <div><div style={{fontSize:12,fontWeight:500}}>{f.name}</div><div style={{fontSize:10,color:sub}}>{fmtDate(f.timestamp)}</div></div>
                    </div>
                    <button onClick={()=>deleteFood(f.id)} style={{background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:11}}>✕</button>
                  </div>
                ))}
            </Sec>
          ):<div onClick={()=>openPaywall()}><LockedCard label={t.foodTitle} icon="🥕" onUnlock={()=>openPaywall()} card={card} border={border} sub={sub} accent={accent}/></div>}

          {isPro?(
            <Sec cardStyle={S.card}>
              <Lbl labelStyle={S.lbl}>{t.symptomsTitle}</Lbl>
              <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:11}}>
                {t.symptomTypes.map((s,i)=>(
                  <button key={i} onClick={()=>addSymptom(i)} style={S.tag(false)}>+ {s}</button>
                ))}
              </div>
              {symptoms.length===0?<div style={{textAlign:"center",padding:"10px",color:sub,fontSize:11}}>{t.noSymptoms}</div>:
                symptoms.slice(0,6).map((s,i)=>(
                  <div key={s.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:i<Math.min(symptoms.length,6)-1?`1px solid ${border}`:"none"}}>
                    <div><div style={{fontSize:12,fontWeight:500}}>{symptomLabel(s.type,t)}</div><div style={{fontSize:10,color:sub}}>{fmtDate(s.timestamp)} {fmtTime(s.timestamp)}</div></div>
                    <button onClick={()=>deleteSymptom(s.id)} style={{background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:11}}>✕</button>
                  </div>
                ))}
            </Sec>
          ):<div onClick={()=>openPaywall()}><LockedCard label={t.symptomsTitle} icon="🤒" onUnlock={()=>openPaywall()} card={card} border={border} sub={sub} accent={accent}/></div>}

          {isPro?(
            <Sec cardStyle={S.card}>
              <div style={{...S.row,marginBottom:10}}>
                <Lbl labelStyle={S.lbl}>{t.vaccinesTitle}</Lbl>
                <button onClick={openAddVaccine} style={{...S.btn(accent),fontSize:10,padding:"5px 11px"}}>+ {t.addVaccine}</button>
              </div>
              {vaccines.length===0?<div style={{textAlign:"center",padding:"10px",color:sub,fontSize:11}}>{t.noVaccines}</div>:
                vaccines.map((v,i)=>(
                  <div key={v.id} onClick={()=>openEditVaccine(v)} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:i<vaccines.length-1?`1px solid ${border}`:"none",cursor:"pointer"}}>
                    <div><div style={{fontSize:12,fontWeight:500}}>{v.name}</div><div style={{fontSize:10,color:sub}}>{v.date||fmtDate(v.timestamp)} {v.note&&`· ${v.note}`}</div></div>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <span style={{color:sub,fontSize:11}}>✏️</span>
                      <button onClick={(e)=>{e.stopPropagation();deleteVaccine(v.id)}} style={{background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:12}}>✕</button>
                    </div>
                  </div>
                ))}
            </Sec>
          ):<div onClick={()=>openPaywall()}><LockedCard label={t.vaccinesTitle} icon="💉" onUnlock={()=>openPaywall()} card={card} border={border} sub={sub} accent={accent}/></div>}
        </div>}

        {/* BABY TAB */}
        {tab==="baby"&&<div className="fade">
          <Sec cardStyle={S.card}>
            <div style={{...S.row,marginBottom:12}}>
              <Lbl labelStyle={S.lbl}>{t.profileTitle}</Lbl>
              {isPro&&babies.length>1&&<button onClick={()=>requestDeleteBaby(activeBaby.id)} style={{background:"transparent",border:`1px solid #f0d0d0`,borderRadius:9,padding:"3px 9px",color:"#c0504a",fontSize:10,cursor:"pointer"}}>{t.deleteBaby}</button>}
            </div>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:10,color:sub,marginBottom:7}}>{t.babyAvatar}</div>
              <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:8}}>
                {["girl","boy","neutral"].map(g=>(
                  <button key={g} onClick={()=>updateBaby(b=>({...b,gender:g}))} style={{...S.tag(activeBaby.gender===g),fontSize:10,padding:"5px 9px"}}>
                    {g==="girl"?"👧 "+t.girl:g==="boy"?"👦 "+t.boy:"🌟 "+t.neutral}
                  </button>
                ))}
              </div>
              <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                {AVATARS[activeBaby.gender||"neutral"].map(em=>(
                  <button key={em} onClick={()=>updateBaby(b=>({...b,avatar:em}))}
                    style={{width:36,height:36,borderRadius:11,border:`2px solid ${activeBaby.avatar===em?accent:border}`,background:activeBaby.avatar===em?"#fdf0e4":"transparent",cursor:"pointer",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.2s"}}>
                    {em}
                  </button>
                ))}
              </div>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              <div>
                <div style={{fontSize:10,color:sub,marginBottom:4}}>{t.babyName}</div>
                <input type="text" style={S.input} placeholder="Luna" value={profile.name||""} onChange={e=>updateBaby(b=>({...b,profile:{...b.profile,name:e.target.value}}))}/>
              </div>
              <div>
                <div style={{fontSize:10,color:sub,marginBottom:4}}>{t.birthDate}</div>
                <DateSelector value={profile.birthDate||""} onChange={v=>updateBaby(b=>({...b,profile:{...b.profile,birthDate:v}}))} t={t} S={S}/>
              </div>
              <div>
                <div style={{fontSize:10,color:sub,marginBottom:4}}>{t.birthWeight}</div>
                <Stepper value={profile.birthWeight||""} onChange={v=>updateBaby(b=>({...b,profile:{...b.profile,birthWeight:v}}))} step={50} min={0} max={9999} S={S} border={border} card={card} text={text}/>
              </div>
              {profile.birthDate&&babyDays!==null&&babyDays>=0&&<div style={{background:dark2?"#1a2a1a":"#f0faf0",border:`1px solid ${dark2?"#2a4a2a":"#c8eac8"}`,borderRadius:9,padding:"7px 11px",fontSize:11,color:dark2?"#80c080":"#2a7a2a"}}>🎂 {getAgeLabel(babyDays,t)}</div>}
            </div>
          </Sec>

          {isPro?(
            <Sec cardStyle={S.card}>
              <div style={{...S.row,marginBottom:10}}>
                <Lbl labelStyle={S.lbl}>{t.growth}</Lbl>
                <button onClick={openAddMeasure} style={{...S.btn(accent),fontSize:10,padding:"5px 11px"}}>+ {t.addMeasure}</button>
              </div>
              {growthData.length>=2&&(
                <div style={{width:"100%",height:160,marginBottom:10}}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={growthData} margin={{top:5,right:8,left:-18,bottom:0}}>
                      <CartesianGrid strokeDasharray="3 3" stroke={border}/>
                      <XAxis dataKey="date" tick={{fontSize:9,fill:sub}}/>
                      <YAxis yAxisId="weight" tick={{fontSize:9,fill:accent}} width={36}/>
                      <YAxis yAxisId="height" orientation="right" tick={{fontSize:9,fill:green}} width={32}/>
                      <Tooltip contentStyle={{background:card,border:`1px solid ${border}`,borderRadius:8,fontSize:11}}/>
                      <Line yAxisId="weight" type="monotone" dataKey="weight" stroke={accent} strokeWidth={2} dot={{r:2}} connectNulls name={`${t.weight}`}/>
                      <Line yAxisId="height" type="monotone" dataKey="height" stroke={green} strokeWidth={2} dot={{r:2}} connectNulls name={`${t.height}`}/>
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
              {measures.length===0?<div style={{textAlign:"center",padding:"12px",color:sub,fontSize:11}}>{t.noHistory}</div>:
                measures.slice(0,5).map((m,i)=>(
                  <div key={m.id} onClick={()=>openEditMeasure(m)} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:i<Math.min(measures.length,5)-1?`1px solid ${border}`:"none",fontSize:11,cursor:"pointer"}}>
                    <div style={{color:sub}}>{fmtDate(m.timestamp)}</div>
                    <div style={{display:"flex",gap:12,alignItems:"center"}}>
                      {m.weight&&<span style={{fontWeight:600,color:accent}}>{m.weight}g</span>}
                      {m.height&&<span style={{fontWeight:600,color:green}}>{m.height}cm</span>}
                      <span style={{color:sub,fontSize:11}}>✏️</span>
                      <button onClick={(e)=>{e.stopPropagation();updateBaby(b=>({...b,measures:b.measures.filter(x=>x.id!==m.id)}))}} style={{background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:10}}>✕</button>
                    </div>
                  </div>
                ))}
            </Sec>
          ):<div onClick={()=>openPaywall()}><LockedCard label={t.growth} icon="📏" onUnlock={()=>openPaywall()} card={card} border={border} sub={sub} accent={accent}/></div>}

          {isPro?(
            <Sec cardStyle={S.card}>
              <Lbl labelStyle={S.lbl}>{t.hydration}</Lbl>
              <div style={{fontSize:10,color:sub,marginBottom:7}}>💡 {t.hydrationTip}</div>
              <div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:7}}>
                {Array.from({length:8}).map((_,i)=><div key={i} style={{fontSize:18,filter:i<hydration.count?"none":"grayscale(1) opacity(0.3)",transition:"all 0.2s"}}>💧</div>)}
              </div>
              <div style={{fontSize:11,color:sub,marginBottom:9}}>{hydration.count} / 8 {t.glasses}</div>
              <div style={{display:"flex",gap:7}}>
                <button onClick={addGlass} style={{...S.btn(accent),fontSize:11,padding:"8px 16px"}}>+ 💧</button>
                <button onClick={removeGlass} style={{...S.btn("transparent",sub,`2px solid ${border}`),fontSize:11,padding:"8px 12px"}}>−</button>
              </div>
            </Sec>
          ):<div onClick={()=>openPaywall()}><LockedCard label={t.hydration} icon="💧" onUnlock={()=>openPaywall()} card={card} border={border} sub={sub} accent={accent}/></div>}

          {isPro?(
            <Sec cardStyle={S.card}>
              <div style={{...S.row,marginBottom:10}}>
                <Lbl labelStyle={S.lbl}>{t.meds}</Lbl>
                <button onClick={openAddMed} style={{...S.btn(dark2?"#2a2a4a":"#2d1a0e"),fontSize:10,padding:"5px 11px"}}>+ {t.addMed}</button>
              </div>
              {meds.length===0?<div style={{textAlign:"center",padding:"10px",color:sub,fontSize:11}}>{t.noMeds}</div>:
                meds.map((m,i)=>(
                  <div key={m.id} onClick={()=>openEditMed(m)} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:i<meds.length-1?`1px solid ${border}`:"none",cursor:"pointer"}}>
                    <div><div style={{fontSize:12,fontWeight:500}}>{m.name} {m.dose&&`· ${m.dose}`}</div><div style={{fontSize:10,color:sub}}>{m.time||fmtTime(m.timestamp)} {m.note&&`· ${m.note}`}</div></div>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <span style={{color:sub,fontSize:11}}>✏️</span>
                      <button onClick={(e)=>{e.stopPropagation();updateBaby(b=>({...b,meds:b.meds.filter(x=>x.id!==m.id)}))}} style={{background:"transparent",border:"none",cursor:"pointer",color:sub,fontSize:12}}>✕</button>
                    </div>
                  </div>
                ))}
            </Sec>
          ):<div onClick={()=>openPaywall()}><LockedCard label={t.meds} icon="💊" onUnlock={()=>openPaywall()} card={card} border={border} sub={sub} accent={accent}/></div>}

          <Sec cardStyle={S.card}>
            <div style={S.row}>
              <div>
                <div style={{fontSize:12,fontWeight:500}}>{t.darkMode} {!isPro&&<span style={{background:"linear-gradient(135deg,#c9874e,#7b4fd4)",borderRadius:6,padding:"1px 5px",fontSize:8,color:"#fff",fontWeight:700,marginLeft:4}}>PRO</span>}</div>
                <div style={{fontSize:10,color:sub}}>22h – 6h</div>
              </div>
              <button onClick={()=>isPro?setNightMode(n=>!n):openPaywall()}
                style={{width:44,height:24,borderRadius:12,background:(isPro&&nightMode)?accent:border,border:"none",cursor:"pointer",position:"relative",transition:"background 0.3s",opacity:isPro?1:0.5}}>
                <div style={{width:18,height:18,borderRadius:9,background:"#fff",position:"absolute",top:3,left:(isPro&&nightMode)?23:3,transition:"left 0.3s",boxShadow:"0 1px 4px rgba(0,0,0,0.2)"}}/>
              </button>
            </div>
            <div style={{...S.row,marginTop:12,paddingTop:12,borderTop:`1px solid ${border}`}}>
              <div>
                <div style={{fontSize:12,fontWeight:500}}>{t.notifTitle} {!isPro&&<span style={{background:"linear-gradient(135deg,#c9874e,#7b4fd4)",borderRadius:6,padding:"1px 5px",fontSize:8,color:"#fff",fontWeight:700,marginLeft:4}}>PRO</span>}</div>
                <div style={{fontSize:10,color:sub}}>{t.notifDesc}</div>
              </div>
              <button onClick={toggleNotifications}
                style={{width:44,height:24,borderRadius:12,background:(isPro&&notifEnabled)?accent:border,border:"none",cursor:"pointer",position:"relative",transition:"background 0.3s",opacity:isPro?1:0.5}}>
                <div style={{width:18,height:18,borderRadius:9,background:"#fff",position:"absolute",top:3,left:(isPro&&notifEnabled)?23:3,transition:"left 0.3s",boxShadow:"0 1px 4px rgba(0,0,0,0.2)"}}/>
              </button>
            </div>
          </Sec>

          <Sec cardStyle={S.card}>
            <Lbl labelStyle={S.lbl}>{t.colorThemeTitle}</Lbl>
            <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
              {Object.entries(COLOR_THEMES).map(([key,th])=>(
                <button key={key} onClick={()=>setColorTheme(key)}
                  style={{display:"flex",flexDirection:"column",alignItems:"center",gap:6,background:"transparent",cursor:"pointer",padding:6,borderRadius:14,border:`2px solid ${colorTheme===key?th.accent:border}`}}>
                  <div style={{display:"flex"}}>
                    {th.swatch.map((c,i)=>(
                      <div key={i} style={{width:18,height:18,borderRadius:"50%",background:c,marginLeft:i>0?-6:0,border:`2px solid ${card}`}}/>
                    ))}
                  </div>
                  <div style={{fontSize:10,color:colorTheme===key?th.accent:sub,fontWeight:colorTheme===key?600:400}}>{t.colorThemes[key]}</div>
                </button>
              ))}
            </div>
          </Sec>

          <Sec cardStyle={S.card}>
            <Lbl labelStyle={S.lbl}>{t.accountTitle}</Lbl>
            <div style={S.row}>
              <div>
                <div style={{fontSize:13,fontWeight:600,color:text}}>{user?t.connectedAs:t.localModeLabel}</div>
                {user&&<div style={{fontSize:10,color:sub}}>{user.email}</div>}
              </div>
              {user
                ? <button onClick={()=>setShowLogoutConfirm(true)} style={{...S.btn("transparent","#c0504a",`2px solid ${dark2?"#4a2a2a":"#f0d0d0"}`),fontSize:11,padding:"8px 14px"}}>{t.logoutBtn}</button>
                : <button onClick={()=>{setSkippedAuth(false);LS.set("skippedAuth",false);}} style={{...S.btn(accent),fontSize:11,padding:"8px 14px"}}>{t.connectAccountBtn}</button>
              }
            </div>
          </Sec>

          <Sec cardStyle={S.card}>
            <Lbl labelStyle={S.lbl}>{t.subscriptionTitle}</Lbl>
            <div style={S.row}>
              <div>
                <div style={{fontSize:13,fontWeight:600,color:isPro?accent:text}}>{isPro?t.currentPlanPro:t.currentPlanFree}</div>
                {isPro&&<div style={{fontSize:10,color:sub}}>{t.monthlyPrice}{t.monthlyPer}</div>}
              </div>
              {isPro
                ? <button onClick={handleDowngrade} style={{...S.btn("transparent",sub,`2px solid ${border}`),fontSize:11,padding:"8px 14px"}}>{t.switchToFree}</button>
                : <button onClick={()=>openPaywall()} style={{...S.btn(accent),fontSize:11,padding:"8px 14px"}}>👑 {t.switchToProBtn}</button>
              }
            </div>
          </Sec>

          <Sec cardStyle={S.card}>
            <Lbl labelStyle={S.lbl}>{t.backupTitle}</Lbl>
            <div style={{fontSize:10,color:sub,marginBottom:10,lineHeight:1.5}}>{t.backupDesc}</div>
            {isPro ? (
              <div style={{display:"flex",gap:8}}>
                <button onClick={exportBackup} style={{...S.btn(dark2?"#2a2a4a":"#2d1a0e"),fontSize:11,flex:1,padding:"10px 8px"}}>💾 {t.exportBackup}</button>
                <button onClick={triggerImport} style={{...S.btn("transparent",sub,`2px solid ${border}`),fontSize:11,flex:1,padding:"10px 8px"}}>📂 {t.importBackup}</button>
                <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImportFile} style={{display:"none"}}/>
              </div>
            ):<div onClick={()=>openPaywall()}><LockedCard label={t.backupTitle} icon="💾" onUnlock={()=>openPaywall()} card={card} border={border} sub={sub} accent={accent}/></div>}
            {importMessage&&(
              <div style={{marginTop:9,fontSize:11,padding:"8px 11px",borderRadius:9,background:importMessage.type==="success"?(dark2?"#1a2a1a":"#f0faf0"):(dark2?"#2a1a1a":"#fdf0f0"),color:importMessage.type==="success"?(dark2?"#80c080":"#2a7a2a"):"#c0504a"}}>
                {importMessage.type==="success"?"✓ ":"⚠️ "}{importMessage.text}
              </div>
            )}
            {isPro&&(
              <div style={{marginTop:12,paddingTop:12,borderTop:`1px solid ${border}`}}>
                <button onClick={exportBackupPDF} style={{...S.btn("transparent",sub,`2px solid ${border}`),fontSize:11,width:"100%",padding:"10px 8px",marginBottom:12}}>📄 {t.exportBackupPdfBtn}</button>
                <div style={{fontSize:11,fontWeight:600,marginBottom:4}}>{t.exportCsvTitle}</div>
                <div style={{fontSize:10,color:sub,marginBottom:9,lineHeight:1.5}}>{t.exportCsvDesc}</div>
                <button onClick={exportPDF} style={{...S.btn(accent),fontSize:11,width:"100%",padding:"10px"}}>📄 {t.exportCsv}</button>
              </div>
            )}
          </Sec>

          <Sec cardStyle={S.card}>
            <Lbl labelStyle={S.lbl}>{t.resetDataTitle}</Lbl>
            <div style={{fontSize:10,color:sub,marginBottom:10,lineHeight:1.5}}>{t.resetDataDesc}</div>
            <button onClick={()=>setShowResetConfirm(true)} style={{...S.btn("transparent","#c0504a",`2px solid ${dark2?"#4a2a2a":"#f0d0d0"}`),fontSize:11,width:"100%"}}>🗑️ {t.resetDataBtn}</button>
          </Sec>
        </div>}

      </div>

      {showPaywall&&<Paywall t={t} onClose={()=>setShowPaywall(false)} onUpgrade={handleUpgrade} onCheckout={handleCheckout} checkoutPending={checkoutPending} checkoutMessage={checkoutMessage} dark={dark2} card={card} text={text} sub={sub} border={border} accent={accent} purple={purple}/>}

      {showProSuccess&&<>
        <div onClick={()=>setShowProSuccess(false)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",backdropFilter:"blur(4px)",zIndex:500}}/>
        <div className="fade lw" style={{position:"fixed",bottom:0,left:0,right:0,background:card,borderRadius:"28px 28px 0 0",padding:"36px 24px 48px",zIndex:501,textAlign:"center"}}>
          <div style={{fontSize:64,marginBottom:12}}>🎉</div>
          <div style={{fontSize:22,fontWeight:700,fontFamily:"'Playfair Display',serif",color:accent,marginBottom:8}}>Bienvenue dans Lunette Pro !</div>
          <div style={{fontSize:14,color:sub,lineHeight:1.6,marginBottom:24}}>Ton abonnement est actif. Toutes les fonctionnalités sont maintenant débloquées pour toi et bébé 🌙</div>
          <div style={{background:dark2?"#1a1a2e":"#fdf6f0",borderRadius:16,padding:"16px",marginBottom:24}}>
            {["👶 Plusieurs bébés","📏 Suivi croissance","🦷 Dentition & Santé","🌙 Mode nuit","🔔 Notifications","💧 Hydratation & humeur"].map((f,i)=>(
              <div key={i} style={{fontSize:13,color:text,padding:"5px 0",display:"flex",alignItems:"center",gap:8,borderBottom:i<5?`1px solid ${border}`:"none"}}>
                <span style={{color:"#27ae60"}}>✓</span> {f}
              </div>
            ))}
          </div>
          <button onClick={()=>setShowProSuccess(false)} style={{width:"100%",padding:"16px",borderRadius:16,border:"none",background:`linear-gradient(135deg,${accent},${purple})`,color:"#fff",fontSize:15,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 20px rgba(201,135,78,0.4)"}}>
            Commencer à utiliser Pro 🚀
          </button>
        </div>
      </>}

      {showBottleModal&&<>
        <div onClick={()=>{setShowBottleModal(false);setBottleDuration(null);}} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:300}}/>
        <div className="fade lw" style={{position:"fixed",bottom:0,left:0,right:0,background:card,borderRadius:"22px 22px 0 0",padding:"22px 18px 40px",zIndex:400}}>
          <div style={{fontSize:15,fontWeight:700,marginBottom:13,fontFamily:"'Playfair Display',serif",color:text}}>🍼 {t.addBottle}</div>
          {bottleDuration&&(
            <div style={{background:dark2?"#1a1a2e":"#fff8f2",border:`1px solid ${dark2?"#2a2a4a":"#f0dcc8"}`,borderRadius:12,padding:"9px 13px",marginBottom:11,fontSize:12,color:accent,display:"flex",alignItems:"center",gap:7,fontWeight:600}}>
              ⏱ {t.timerDuration} : {fmtDur(bottleDuration,t)}
            </div>
          )}
          <div style={{display:"flex",gap:7,marginBottom:11,flexWrap:"wrap"}}>
            {[60,90,120,150,180].map(ml=><button key={ml} onClick={()=>setBottleAmount(ml.toString())} style={{...S.tag(bottleAmount===ml.toString()),fontSize:12}}>{ml} ml</button>)}
          </div>
          <Stepper value={bottleAmount} onChange={setBottleAmount} step={10} min={0} max={500} S={S} border={border} card={card} text={text}/>
          <div style={{display:"flex",gap:9,marginTop:14}}>
            <button onClick={()=>{setShowBottleModal(false);setBottleDuration(null);}} style={{...S.btn("transparent",sub,`2px solid ${border}`),flex:1}}>{t.cancel}</button>
            <button onClick={addBottle} style={{...S.btn(dark2?"#3a2a1a":"#2d1a0e"),flex:2}}>{t.confirm}</button>
          </div>
        </div>
      </>}

      {showAddBabyModal&&<>
        <div onClick={()=>setShowAddBabyModal(false)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:300}}/>
        <div className="fade lw" style={{position:"fixed",bottom:0,left:0,right:0,background:card,borderRadius:"22px 22px 0 0",padding:"22px 18px 40px",zIndex:400,maxHeight:"85vh",overflowY:"auto"}}>
          <div style={{fontSize:15,fontWeight:700,marginBottom:13,fontFamily:"'Playfair Display',serif",color:text}}>✨ {t.addBaby}</div>
          <div style={{display:"flex",gap:5,marginBottom:9,flexWrap:"wrap"}}>
            {["girl","boy","neutral"].map(g=><button key={g} onClick={()=>setNewBabyForm(f=>({...f,gender:g,avatar:AVATARS[g][0]}))} style={{...S.tag(newBabyForm.gender===g),fontSize:10,padding:"5px 9px"}}>{g==="girl"?"👧 "+t.girl:g==="boy"?"👦 "+t.boy:"🌟 "+t.neutral}</button>)}
          </div>
          <div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:12}}>
            {AVATARS[newBabyForm.gender||"neutral"].map(em=><button key={em} onClick={()=>setNewBabyForm(f=>({...f,avatar:em}))} style={{width:36,height:36,borderRadius:11,border:`2px solid ${newBabyForm.avatar===em?accent:border}`,background:newBabyForm.avatar===em?"#fdf0e4":"transparent",cursor:"pointer",fontSize:18,display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.2s"}}>{em}</button>)}
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:13}}>
            <div>
              <div style={{fontSize:10,color:sub,marginBottom:4}}>{t.babyName}</div>
              <input type="text" style={S.input} placeholder="Luna" value={newBabyForm.name||""} onChange={e=>setNewBabyForm(f=>({...f,name:e.target.value}))}/>
            </div>
            <div>
              <div style={{fontSize:10,color:sub,marginBottom:4}}>{t.birthDate}</div>
              <DateSelector value={newBabyForm.birthDate||""} onChange={v=>setNewBabyForm(f=>({...f,birthDate:v}))} t={t} S={S}/>
            </div>
            <div>
              <div style={{fontSize:10,color:sub,marginBottom:4}}>{t.birthWeight}</div>
              <Stepper value={newBabyForm.birthWeight||""} onChange={v=>setNewBabyForm(f=>({...f,birthWeight:v}))} step={50} min={0} max={9999} S={S} border={border} card={card} text={text}/>
            </div>
          </div>
          <div style={{display:"flex",gap:9}}>
            <button onClick={()=>setShowAddBabyModal(false)} style={{...S.btn("transparent",sub,`2px solid ${border}`),flex:1}}>{t.cancel}</button>
            <button onClick={addNewBaby} style={{...S.btn(dark2?"#3a2a1a":"#2d1a0e"),flex:2}}>{t.confirm}</button>
          </div>
        </div>
      </>}

      {showDeleteConfirm&&<>
        <div onClick={()=>{setShowDeleteConfirm(false);setBabyToDeleteId(null);}} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:300}}/>
        <div className="fade lw" style={{position:"fixed",bottom:0,left:0,right:0,background:card,borderRadius:"22px 22px 0 0",padding:"26px 18px 40px",zIndex:400,textAlign:"center"}}>
          <div style={{fontSize:38,marginBottom:10}}>{babyToDelete?.avatar||"👶"}</div>
          <div style={{fontSize:14,fontWeight:600,color:text,marginBottom:6}}>{babyToDelete?.profile?.name||t.babyNumber}</div>
          <div style={{fontSize:12,color:sub,marginBottom:20}}>{t.deleteBabyConfirm}</div>
          <div style={{display:"flex",gap:9}}>
            <button onClick={()=>{setShowDeleteConfirm(false);setBabyToDeleteId(null);}} style={{...S.btn("transparent",sub,`2px solid ${border}`),flex:1}}>{t.cancel}</button>
            <button onClick={confirmDeleteBaby} style={{...S.btn("#c0504a"),flex:1}}>{t.delete}</button>
          </div>
        </div>
      </>}

      {showResetConfirm&&<>
        <div onClick={()=>setShowResetConfirm(false)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:300}}/>
        <div className="fade lw" style={{position:"fixed",bottom:0,left:0,right:0,background:card,borderRadius:"22px 22px 0 0",padding:"26px 18px 40px",zIndex:400,textAlign:"center"}}>
          <div style={{fontSize:38,marginBottom:10}}>🗑️</div>
          <div style={{fontSize:14,fontWeight:600,color:text,marginBottom:6}}>{activeBaby.profile.name||t.babyNumber}</div>
          <div style={{fontSize:12,color:sub,marginBottom:20}}>{t.resetDataConfirm}</div>
          <div style={{display:"flex",gap:9}}>
            <button onClick={()=>setShowResetConfirm(false)} style={{...S.btn("transparent",sub,`2px solid ${border}`),flex:1}}>{t.cancel}</button>
            <button onClick={resetBabyData} style={{...S.btn("#c0504a"),flex:1}}>{t.delete}</button>
          </div>
        </div>
      </>}

      {showLogoutConfirm&&<>
        <div onClick={()=>setShowLogoutConfirm(false)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:300}}/>
        <div className="fade lw" style={{position:"fixed",bottom:0,left:0,right:0,background:card,borderRadius:"22px 22px 0 0",padding:"26px 18px 40px",zIndex:400,textAlign:"center"}}>
          <div style={{fontSize:38,marginBottom:10}}>👋</div>
          <div style={{fontSize:12,color:sub,marginBottom:20}}>{t.logoutConfirm}</div>
          <div style={{display:"flex",gap:9}}>
            <button onClick={()=>setShowLogoutConfirm(false)} style={{...S.btn("transparent",sub,`2px solid ${border}`),flex:1}}>{t.cancel}</button>
            <button onClick={async()=>{await logout();setShowLogoutConfirm(false);}} style={{...S.btn("#c0504a"),flex:1}}>{t.logoutBtn}</button>
          </div>
        </div>
      </>}

      {showMedModal&&<>
        <div onClick={()=>{setShowMedModal(false);setEditingMedId(null);}} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:300}}/>
        <div className="fade lw" style={{position:"fixed",bottom:0,left:0,right:0,background:card,borderRadius:"22px 22px 0 0",padding:"22px 18px 40px",zIndex:400}}>
          <div style={{fontSize:15,fontWeight:700,marginBottom:13,fontFamily:"'Playfair Display',serif",color:text}}>💊 {t.meds}</div>
          <div style={{display:"flex",flexDirection:"column",gap:9,marginBottom:13}}>
            {[{key:"name",label:t.medName,ph:"Doliprane"},{key:"dose",label:t.medDose,ph:"250mg"},{key:"time",label:t.medTime,ph:"08:00"},{key:"note",label:t.medNote,ph:"..."}].map(({key,label,ph})=>(
              <div key={key}><div style={{fontSize:10,color:sub,marginBottom:4}}>{label}</div><input style={S.input} placeholder={ph} value={medForm[key]} onChange={e=>setMedForm(f=>({...f,[key]:e.target.value}))}/></div>
            ))}
          </div>
          <div style={{display:"flex",gap:9}}>
            {editingMedId&&(
              <button onClick={()=>{updateBaby(b=>({...b,meds:b.meds.filter(x=>x.id!==editingMedId)}));setEditingMedId(null);setShowMedModal(false);}} style={{...S.btn("transparent","#c0504a",`2px solid ${dark2?"#4a2a2a":"#f0d0d0"}`),flex:1}}>🗑️</button>
            )}
            <button onClick={()=>{setShowMedModal(false);setEditingMedId(null);}} style={{...S.btn("transparent",sub,`2px solid ${border}`),flex:1}}>{t.cancel}</button>
            <button onClick={saveMed} style={{...S.btn(dark2?"#3a2a1a":"#2d1a0e"),flex:2}}>{editingMedId?t.save:t.confirm}</button>
          </div>
        </div>
      </>}

      {showMeasureModal&&<>
        <div onClick={()=>{setShowMeasureModal(false);setEditingMeasureId(null);}} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:300}}/>
        <div className="fade lw" style={{position:"fixed",bottom:0,left:0,right:0,background:card,borderRadius:"22px 22px 0 0",padding:"22px 18px 40px",zIndex:400}}>
          <div style={{fontSize:15,fontWeight:700,marginBottom:13,fontFamily:"'Playfair Display',serif",color:text}}>📏 {t.addMeasure}</div>
          <div style={{display:"flex",flexDirection:"column",gap:13,marginBottom:13}}>
            <div>
              <div style={{fontSize:10,color:sub,marginBottom:6}}>{t.weight}</div>
              <Stepper value={measureForm.weight} onChange={v=>setMeasureForm(f=>({...f,weight:v}))} step={50} min={0} max={50000} S={S} border={border} card={card} text={text}/>
            </div>
            <div>
              <div style={{fontSize:10,color:sub,marginBottom:6}}>{t.height}</div>
              <Stepper value={measureForm.height} onChange={v=>setMeasureForm(f=>({...f,height:v}))} step={1} min={0} max={200} S={S} border={border} card={card} text={text}/>
            </div>
          </div>
          <div style={{display:"flex",gap:9}}>
            {editingMeasureId&&(
              <button onClick={()=>{updateBaby(b=>({...b,measures:b.measures.filter(x=>x.id!==editingMeasureId)}));setEditingMeasureId(null);setShowMeasureModal(false);}} style={{...S.btn("transparent","#c0504a",`2px solid ${dark2?"#4a2a2a":"#f0d0d0"}`),flex:1}}>🗑️</button>
            )}
            <button onClick={()=>{setShowMeasureModal(false);setEditingMeasureId(null);}} style={{...S.btn("transparent",sub,`2px solid ${border}`),flex:1}}>{t.cancel}</button>
            <button onClick={saveMeasure} style={{...S.btn(dark2?"#3a2a1a":"#2d1a0e"),flex:2}}>{editingMeasureId?t.save:t.confirm}</button>
          </div>
        </div>
      </>}

      {showTeethModal&&<>
        <div onClick={()=>{setShowTeethModal(false);setTeethSymptomSelection([]);}} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:300}}/>
        <div className="fade lw" style={{position:"fixed",bottom:0,left:0,right:0,background:card,borderRadius:"22px 22px 0 0",padding:"22px 18px 40px",zIndex:400}}>
          <div style={{fontSize:15,fontWeight:700,marginBottom:13,fontFamily:"'Playfair Display',serif",color:text}}>🦷 {t.addTeethEpisode}</div>
          <div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:14}}>
            {t.teethSymptomsList.map((s,i)=>(
              <button key={i} onClick={()=>toggleTeethSymptom(i)} style={S.tag(teethSymptomSelection.includes(i))}>{s}</button>
            ))}
          </div>
          <div style={{display:"flex",gap:9}}>
            <button onClick={()=>{setShowTeethModal(false);setTeethSymptomSelection([]);}} style={{...S.btn("transparent",sub,`2px solid ${border}`),flex:1}}>{t.cancel}</button>
            <button onClick={saveTeethEvent} style={{...S.btn(dark2?"#3a2a1a":"#2d1a0e"),flex:2}}>{t.confirm}</button>
          </div>
        </div>
      </>}

      {showVaccineModal&&<>
        <div onClick={()=>{setShowVaccineModal(false);setEditingVaccineId(null);}} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:300}}/>
        <div className="fade lw" style={{position:"fixed",bottom:0,left:0,right:0,background:card,borderRadius:"22px 22px 0 0",padding:"22px 18px 40px",zIndex:400}}>
          <div style={{fontSize:15,fontWeight:700,marginBottom:13,fontFamily:"'Playfair Display',serif",color:text}}>💉 {t.vaccinesTitle}</div>
          <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:13}}>
            <div>
              <div style={{fontSize:10,color:sub,marginBottom:4}}>{t.vaccineName}</div>
              <input style={S.input} placeholder="ROR, DTP..." value={vaccineForm.name} onChange={e=>setVaccineForm(f=>({...f,name:e.target.value}))}/>
            </div>
            <div>
              <div style={{fontSize:10,color:sub,marginBottom:4}}>{t.vaccineDate}</div>
              <DateSelector value={vaccineForm.date||""} onChange={v=>setVaccineForm(f=>({...f,date:v}))} t={t} S={S}/>
            </div>
            <div>
              <div style={{fontSize:10,color:sub,marginBottom:4}}>{t.vaccineNote}</div>
              <input style={S.input} placeholder="..." value={vaccineForm.note} onChange={e=>setVaccineForm(f=>({...f,note:e.target.value}))}/>
            </div>
          </div>
          <div style={{display:"flex",gap:9}}>
            {editingVaccineId&&(
              <button onClick={()=>{deleteVaccine(editingVaccineId);setEditingVaccineId(null);setShowVaccineModal(false);}} style={{...S.btn("transparent","#c0504a",`2px solid ${dark2?"#4a2a2a":"#f0d0d0"}`),flex:1}}>🗑️</button>
            )}
            <button onClick={()=>{setShowVaccineModal(false);setEditingVaccineId(null);}} style={{...S.btn("transparent",sub,`2px solid ${border}`),flex:1}}>{t.cancel}</button>
            <button onClick={saveVaccine} style={{...S.btn(dark2?"#3a2a1a":"#2d1a0e"),flex:2}}>{editingVaccineId?t.save:t.confirm}</button>
          </div>
        </div>
      </>}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}