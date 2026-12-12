import { Language } from '../types/app';

export interface Translations {
  brand: string;
  nav: {
    home: string;
    simulator: string;
    code: string;
    missions: string;
    unity: string;
    launchDrive: string;
  };
  subNav: {
    lessons: string;
    signs: string;
    exams: string;
    profile: string;
    results: string;
    settings: string;
  };
  home: {
    kicker: string;
    heroTitle: string;
    heroDesc: string;
    startPractice: string;
    openCode: string;
    legalBanner: string;
    citiesTitle: string;
    quickModulesTitle: string;
    instructorTitle: string;
    instructorDesc: string;
  };
  simulator: {
    speed: string;
    gear: string;
    score: string;
    clutch: string;
    blinkerLeft: string;
    blinkerRight: string;
    handbrake: string;
    camera: string;
    reset: string;
    finish: string;
    hideControls: string;
    showControls: string;
    manual: string;
    automatic: string;
    stalled: string;
    restartEngine: string;
    instructorTitle: string;
    trafficLight: string;
    zoneLimit: string;
    parkingGuide: string;
  };
  scoring: {
    signs: string;
    lights: string;
    speed: string;
    signals: string;
    priority: string;
    control: string;
    pedestrians: string;
    parking: string;
  };
  settings: {
    title: string;
    language: string;
    transmission: string;
    audio: string;
    sensitivity: string;
    driverName: string;
    resetData: string;
    saved: string;
  };
  common: {
    educationalDisclaimer: string;
    startMission: string;
    passed: string;
    needsWork: string;
    copyCode: string;
    copied: string;
    downloadFile: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  fr: {
    brand: 'Auto-École 3D Bénin',
    nav: {
      home: 'Jouer',
      simulator: 'Conduite pratique',
      code: 'Code & Examens',
      missions: 'Missions & Profil',
      unity: 'Unity 3D C#',
      launchDrive: 'Démarrer la conduite',
    },
    subNav: {
      lessons: 'Apprendre le Code',
      signs: 'Panneaux routiers',
      exams: 'Examens blancs',
      profile: 'Mon profil',
      results: 'Mes résultats',
      settings: 'Paramètres',
    },
    home: {
      kicker: 'Spécial Grands Débutants · Bénin · Loi n° 2026-18 du 10 novembre 2026',
      heroTitle: 'Apprenez facilement le Code de la route béninois et la conduite 3D dès zéro',
      heroDesc:
        'Un jeu pensé uniquement pour les débutants : conduite automatique facile sans calage en voiture ou à moto (zémidjan), balises lumineuses guidées et moniteur bienveillant à Cotonou, Porto-Novo, Abomey-Calavi et Parakou.',
      startPractice: 'Lancer le simulateur 3D',
      openCode: 'Étudier le Code',
      legalBanner:
        'Application strictement éducative conforme aux principes de la loi n° 2026-18 du 10 novembre 2026. Ne délivre aucun permis de conduire officiel.',
      citiesTitle: 'Environnements routiers du Bénin',
      quickModulesTitle: 'Parcours de formation',
      instructorTitle: 'Moniteur virtuel adaptatif',
      instructorDesc:
        'Analyse en temps réel vos feux, priorités, clignotants, vitesse et créneaux sur 100 points pour cibler vos exercices prioritaires.',
    },
    simulator: {
      speed: 'Vitesse',
      gear: 'Rapport',
      score: 'Note /100',
      clutch: 'Embrayage',
      blinkerLeft: 'Clign. G',
      blinkerRight: 'Clign. D',
      handbrake: 'Frein à main',
      camera: 'Caméra',
      reset: 'Réinitialiser',
      finish: 'Terminer la session',
      hideControls: 'Masquer les commandes',
      showControls: 'Afficher les commandes',
      manual: 'Manuelle',
      automatic: 'Automatique',
      stalled: 'Moteur calé — Appuyez sur Embrayage [C] + Démarrer',
      restartEngine: 'Redémarrer',
      instructorTitle: 'Moniteur virtuel',
      trafficLight: 'Feu tricolore',
      zoneLimit: 'Limitation',
      parkingGuide: 'Zone créneau',
    },
    scoring: {
      signs: 'Respect des panneaux',
      lights: 'Respect des feux',
      speed: 'Gestion de la vitesse',
      signals: 'Clignotants',
      priority: 'Respect des priorités',
      control: 'Maîtrise du véhicule',
      pedestrians: 'Respect des piétons',
      parking: 'Stationnement & créneau',
    },
    settings: {
      title: 'Paramètres du simulateur',
      language: 'Langue de l’interface',
      transmission: 'Boîte de vitesses par défaut',
      audio: 'Synthèse sonore moteur & alertes',
      sensitivity: 'Sensibilité de la direction',
      driverName: 'Nom de l’apprenant',
      resetData: 'Réinitialiser ma progression',
      saved: 'Enregistré automatiquement',
    },
    common: {
      educationalDisclaimer:
        'Outil de simulation éducative uniquement — ne remplace pas la formation en auto-école agréée ni l’examen officiel du permis de conduire au Bénin.',
      startMission: 'Lancer la mission',
      passed: 'Validé',
      needsWork: 'À retravailler',
      copyCode: 'Copier le script',
      copied: 'Copié',
      downloadFile: 'Télécharger .cs',
    },
  },
  en: {
    brand: 'Auto-École 3D Bénin',
    nav: {
      home: 'Play',
      simulator: 'Practice Drive',
      code: 'Code & Exams',
      missions: 'Missions & Profile',
      unity: 'Unity 3D C#',
      launchDrive: 'Start Driving',
    },
    subNav: {
      lessons: 'Learn the Code',
      signs: 'Road Signs',
      exams: 'Mock Exams',
      profile: 'My Profile',
      results: 'My Results',
      settings: 'Settings',
    },
    home: {
      kicker: 'For Complete Beginners · Benin · Law No. 2026-18 of November 10, 2026',
      heroTitle: 'Learn Benin Traffic Rules and Easy 3D Driving from Scratch',
      heroDesc:
        'Designed exclusively for beginners: smooth stall-free automatic car or motorcycle driving, glowing checkpoint guidance, and a supportive virtual instructor across Cotonou, Porto-Novo, Abomey-Calavi and Parakou.',
      startPractice: 'Launch 3D Simulator',
      openCode: 'Study Traffic Code',
      legalBanner:
        'Strictly educational training tool aligned with Benin Law No. 2026-18 of November 10, 2026. Does not issue an official driver’s license.',
      citiesTitle: 'Benin Driving Environments',
      quickModulesTitle: 'Training Modules',
      instructorTitle: 'Adaptive Virtual Instructor',
      instructorDesc:
        'Evaluates traffic lights, right-of-way, indicators, speed control, pedestrians and parking on a 100-point rubric.',
    },
    simulator: {
      speed: 'Speed',
      gear: 'Gear',
      score: 'Score /100',
      clutch: 'Clutch',
      blinkerLeft: 'Left Ind.',
      blinkerRight: 'Right Ind.',
      handbrake: 'Handbrake',
      camera: 'Camera',
      reset: 'Reset',
      finish: 'Finish Session',
      hideControls: 'Hide Controls',
      showControls: 'Show Controls',
      manual: 'Manual',
      automatic: 'Automatic',
      stalled: 'Engine stalled — Hold Clutch [C] + Start',
      restartEngine: 'Restart Engine',
      instructorTitle: 'Virtual Instructor',
      trafficLight: 'Traffic Light',
      zoneLimit: 'Speed Limit',
      parkingGuide: 'Parking Zone',
    },
    scoring: {
      signs: 'Road Signs',
      lights: 'Traffic Lights',
      speed: 'Speed Control',
      signals: 'Turn Signals',
      priority: 'Right of Way',
      control: 'Vehicle Control',
      pedestrians: 'Pedestrians',
      parking: 'Parking Maneuvers',
    },
    settings: {
      title: 'Simulator Settings',
      language: 'Interface Language',
      transmission: 'Default Gearbox',
      audio: 'Engine & Alert Audio',
      sensitivity: 'Steering Sensitivity',
      driverName: 'Learner Name',
      resetData: 'Reset All Progress',
      saved: 'Saved automatically',
    },
    common: {
      educationalDisclaimer:
        'Educational training tool only — does not issue an official Benin driver’s license.',
      startMission: 'Start Mission',
      passed: 'Passed',
      needsWork: 'Needs Practice',
      copyCode: 'Copy Script',
      copied: 'Copied',
      downloadFile: 'Download .cs',
    },
  },
  es: {
    brand: 'Auto-École 3D Bénin',
    nav: {
      home: 'Jugar',
      simulator: 'Conducción 3D',
      code: 'Código y Exámenes',
      missions: 'Misiones y Perfil',
      unity: 'Unity 3D C#',
      launchDrive: 'Iniciar conducción',
    },
    subNav: {
      lessons: 'Aprender el Código',
      signs: 'Señales viales',
      exams: 'Exámenes de prueba',
      profile: 'Mi perfil',
      results: 'Mis resultados',
      settings: 'Ajustes',
    },
    home: {
      kicker: 'Especial Principiantes · Benín · Ley n° 2026-18 del 10 de noviembre de 2026',
      heroTitle: 'Aprende fácil el Código vial de Benín y conducción 3D desde cero',
      heroDesc:
        'Pensado exclusivamente para principiantes: conducción automática fácil sin calarse en coche o moto, guía luminosa paso a paso e instructor amable en Cotonú, Porto-Novo, Abomey-Calavi y Parakou.',
      startPractice: 'Abrir simulador 3D',
      openCode: 'Estudiar el Código',
      legalBanner:
        'Herramienta estrictamente educativa conforme a la Ley n° 2026-18 del 10 de noviembre de 2026. No expide licencia de conducir oficial.',
      citiesTitle: 'Entornos viales de Benín',
      quickModulesTitle: 'Módulos de formación',
      instructorTitle: 'Instructor virtual adaptativo',
      instructorDesc:
        'Evalúa semáforos, prioridades, intermitentes, velocidad, peatones y estacionamiento sobre 100 puntos.',
    },
    simulator: {
      speed: 'Velocidad',
      gear: 'Marcha',
      score: 'Nota /100',
      clutch: 'Embrague',
      blinkerLeft: 'Interm. Izq',
      blinkerRight: 'Interm. Der',
      handbrake: 'Freno mano',
      camera: 'Cámara',
      reset: 'Reiniciar',
      finish: 'Finalizar sesión',
      hideControls: 'Ocultar controles',
      showControls: 'Mostrar controles',
      manual: 'Manual',
      automatic: 'Automática',
      stalled: 'Motor calado — Embrague [C] + Arrancar',
      restartEngine: 'Arrancar',
      instructorTitle: 'Instructor virtual',
      trafficLight: 'Semáforo',
      zoneLimit: 'Límite',
      parkingGuide: 'Zona aparcamiento',
    },
    scoring: {
      signs: 'Respeto de señales',
      lights: 'Respeto de semáforos',
      speed: 'Control de velocidad',
      signals: 'Intermitentes',
      priority: 'Prioridades',
      control: 'Control del vehículo',
      pedestrians: 'Peatones',
      parking: 'Estacionamiento',
    },
    settings: {
      title: 'Ajustes del simulador',
      language: 'Idioma de la interfaz',
      transmission: 'Transmisión predeterminada',
      audio: 'Audio del motor y alertas',
      sensitivity: 'Sensibilidad de dirección',
      driverName: 'Nombre del alumno',
      resetData: 'Restablecer progreso',
      saved: 'Guardado automáticamente',
    },
    common: {
      educationalDisclaimer:
        'Herramienta exclusivamente educativa — no otorga licencia de conducir oficial en Benín.',
      startMission: 'Iniciar misión',
      passed: 'Aprobado',
      needsWork: 'Por mejorar',
      copyCode: 'Copiar script',
      copied: 'Copiado',
      downloadFile: 'Descargar .cs',
    },
  },
  pt: {
    brand: 'Auto-École 3D Bénin',
    nav: {
      home: 'Jogar',
      simulator: 'Condução 3D',
      code: 'Código e Exames',
      missions: 'Missões e Perfil',
      unity: 'Unity 3D C#',
      launchDrive: 'Iniciar condução',
    },
    subNav: {
      lessons: 'Aprender o Código',
      signs: 'Sinais de trânsito',
      exams: 'Exames simulados',
      profile: 'Meu perfil',
      results: 'Meus resultados',
      settings: 'Definições',
    },
    home: {
      kicker: 'Especial Principiantes · Benim · Lei n.º 2026-18 de 10 de novembro de 2026',
      heroTitle: 'Aprenda fácil o Código da Estrada do Benim e condução 3D do zero',
      heroDesc:
        'Criado exclusivamente para iniciantes: condução automática fácil sem ir abaixo em carro ou mota, balizas luminosas passo a passo e instrutor paciente em Cotonou, Porto-Novo, Abomey-Calavi e Parakou.',
      startPractice: 'Abrir simulador 3D',
      openCode: 'Estudar o Código',
      legalBanner:
        'Ferramenta estritamente educativa em conformidade com a Lei n.º 2026-18 de 10 de novembro de 2026. Não emite carta de condução oficial.',
      citiesTitle: 'Ambientes rodoviários do Benim',
      quickModulesTitle: 'Módulos de formação',
      instructorTitle: 'Instrutor virtual adaptativo',
      instructorDesc:
        'Avalia semáforos, prioridades, piscas, velocidade, peões e estacionamento numa escala de 100 pontos.',
    },
    simulator: {
      speed: 'Velocidade',
      gear: 'Mudança',
      score: 'Nota /100',
      clutch: 'Embraiagem',
      blinkerLeft: 'Pisca Esq',
      blinkerRight: 'Pisca Dir',
      handbrake: 'Travão mão',
      camera: 'Câmara',
      reset: 'Reiniciar',
      finish: 'Terminar sessão',
      hideControls: 'Ocultar controlos',
      showControls: 'Mostrar controlos',
      manual: 'Manual',
      automatic: 'Automática',
      stalled: 'Motor foi abaixo — Embraiagem [C] + Ligar',
      restartEngine: 'Ligar motor',
      instructorTitle: 'Instrutor virtual',
      trafficLight: 'Semáforo',
      zoneLimit: 'Limite',
      parkingGuide: 'Zona estacionamento',
    },
    scoring: {
      signs: 'Respeito dos sinais',
      lights: 'Respeito dos semáforos',
      speed: 'Gestão da velocidade',
      signals: 'Uso dos piscas',
      priority: 'Prioridades',
      control: 'Controlo do veículo',
      pedestrians: 'Respeito pelos peões',
      parking: 'Estacionamento',
    },
    settings: {
      title: 'Definições do simulador',
      language: 'Idioma da interface',
      transmission: 'Caixa por defeito',
      audio: 'Áudio do motor e alertas',
      sensitivity: 'Sensibilidade da direção',
      driverName: 'Nome do aluno',
      resetData: 'Repor progresso',
      saved: 'Guardado automaticamente',
    },
    common: {
      educationalDisclaimer:
        'Ferramenta exclusivamente educativa — não substitui a carta de condução oficial no Benim.',
      startMission: 'Iniciar missão',
      passed: 'Aprovado',
      needsWork: 'A melhorar',
      copyCode: 'Copiar script',
      copied: 'Copiado',
      downloadFile: 'Descarregar .cs',
    },
  },
};
