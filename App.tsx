import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Animated,
  Platform,
  Pressable as NativePressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Modal,
  Text,
  type PressableProps,
  type PressableStateCallbackType,
  View,
} from 'react-native';
import Lobby from './Lobby';

type Language = 'en' | 'es' | 'fr';
type Theme = 'dark' | 'vibrant' | 'light';
type Difficulty = 'easy' | 'medium' | 'hard' | 'survival' | 'mixed';
type EndReason = 'win' | 'lose' | null;
type LobbySetup = { categoryId: string; difficulty: Difficulty; sport: string | null };
type LeaderboardEntry = { name: string; category: string; score: number; savedAt: number };
const LEADERBOARD_STORAGE_KEY = 'brainbites.leaderboard.v1';
const LEGACY_HIGH_SCORES_STORAGE_KEY = 'brainbites.highScores.v1';

const AnimatedPressableBase = Animated.createAnimatedComponent(NativePressable);

function AnimatedPressable({ style, onPressIn, onPressOut, ...props }: PressableProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const getAnimatedStyle = (state: PressableStateCallbackType) => [
    typeof style === 'function' ? style(state) : style,
    { transform: [{ scale }] },
  ];

  return (
    <AnimatedPressableBase
      {...props}
      style={getAnimatedStyle}
      onPressIn={(event) => {
        Animated.spring(scale, { toValue: 0.96, speed: 28, bounciness: 5, useNativeDriver: Platform.OS !== 'web' }).start();
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        Animated.spring(scale, { toValue: 1, speed: 24, bounciness: 5, useNativeDriver: Platform.OS !== 'web' }).start();
        onPressOut?.(event);
      }}
    />
  );
}

const Pressable = AnimatedPressable;

type Question = {
  prompt: Record<Language, string>;
  options: Record<Language, string[]>;
  answer: number;
};

type Category = {
  id: string;
  name: Record<Language, string>;
  description: Record<Language, string>;
  emoji: string;
  tint: string;
  questions: Question[];
};

const copy = {
  en: {
    daily: 'Daily quiz', settings: 'Settings', home: 'Home', choose: 'Pick your next',
    brainbite: 'BrainBite', subtitle: 'Choose a topic and see how much you know.',
    ready: 'READY, SET, THINK', questions: 'questions', allCategories: 'All categories',
    question: 'Question', next: 'Next question', seeResults: 'See results',
    greatRun: 'Great run!', scored: 'You scored', in: 'in', playAgain: 'Play again',
    chooseAnother: 'Choose another category', appearance: 'Appearance',
    theme: 'Background theme', dark: 'Dark Mode', vibrant: 'Vibrant Gradient',
    light: 'Light Mode', sound: 'Sound', effects: 'Sound effects',
    music: 'Background music', language: 'Language', save: 'Done',
    audioHint: 'Audio previews are available in the browser version.',
    configure: 'Set up your game', categoryLabel: 'Trivia category',
    difficulty: 'Difficulty', easy: 'Easy · 1× points', medium: 'Medium · 2× points',
    hard: 'Hard · 3× points', gameMode: 'Game mode',
    classic: 'Classic · 10 questions', blitz: 'Timed Blitz · 60 seconds',
    survival: 'Survival · 3 wrong answers ends the game', startGame: 'Start game',
    roundComplete: 'Round complete!', timeUp: "Time's up!", survivalOver: 'Three wrong answers!',
    remaining: 'wrong', seconds: 'sec',
    progress: 'Progress', streak: 'streak', accuracy: 'Accuracy', bestStreak: 'Best streak',
    highScores: 'Local high scores', noScores: 'Finish a round to save your first score.',
    storageError: 'Could not save local scores', newRecord: 'New high score!',
    easyLabel: 'Easy', mediumLabel: 'Medium', hardLabel: 'Hard',
    classicLabel: 'Classic', blitzLabel: 'Timed Blitz', survivalLabel: 'Survival',
  },
  es: {
    daily: 'Reto diario', settings: 'Ajustes', home: 'Inicio', choose: 'Elige tu próximo',
    brainbite: 'BrainBite', subtitle: 'Elige un tema y demuestra lo que sabes.',
    ready: 'PREPARADOS, LISTOS, A PENSAR', questions: 'preguntas', allCategories: 'Todas las categorías',
    question: 'Pregunta', next: 'Siguiente pregunta', seeResults: 'Ver resultados',
    greatRun: '¡Buen trabajo!', scored: 'Tu puntuación:', in: 'en', playAgain: 'Jugar otra vez',
    chooseAnother: 'Elegir otra categoría', appearance: 'Apariencia',
    theme: 'Tema de fondo', dark: 'Modo oscuro', vibrant: 'Degradado vibrante',
    light: 'Modo claro', sound: 'Sonido', effects: 'Efectos de sonido',
    music: 'Música de fondo', language: 'Idioma', save: 'Listo',
    audioHint: 'Las vistas previas de audio están disponibles en la versión web.',
    configure: 'Prepara tu partida', categoryLabel: 'Categoría de trivia',
    difficulty: 'Dificultad', easy: 'Fácil · 1× puntos', medium: 'Media · 2× puntos',
    hard: 'Difícil · 3× puntos', gameMode: 'Modo de juego',
    classic: 'Clásico · 10 preguntas', blitz: 'Reto contrarreloj · 60 segundos',
    survival: 'Supervivencia · 3 errores terminan la partida', startGame: 'Empezar',
    roundComplete: '¡Ronda completada!', timeUp: '¡Se acabó el tiempo!', survivalOver: '¡Tres respuestas incorrectas!',
    remaining: 'errores', seconds: 's',
    progress: 'Progreso', streak: 'racha', accuracy: 'Precisión', bestStreak: 'Mejor racha',
    highScores: 'Récords locales', noScores: 'Termina una ronda para guardar tu primera puntuación.',
    storageError: 'No se pudieron guardar los récords locales', newRecord: '¡Nuevo récord!',
    easyLabel: 'Fácil', mediumLabel: 'Media', hardLabel: 'Difícil',
    classicLabel: 'Clásico', blitzLabel: 'Contrarreloj', survivalLabel: 'Supervivencia',
  },
  fr: {
    daily: 'Quiz du jour', settings: 'Paramètres', home: 'Accueil', choose: 'Choisis ton prochain',
    brainbite: 'BrainBite', subtitle: 'Choisis un thème et teste tes connaissances.',
    ready: 'À VOS MARQUES, PRÊTS, RÉFLÉCHISSEZ', questions: 'questions', allCategories: 'Toutes les catégories',
    question: 'Question', next: 'Question suivante', seeResults: 'Voir les résultats',
    greatRun: 'Bien joué !', scored: 'Ton score :', in: 'en', playAgain: 'Rejouer',
    chooseAnother: 'Choisir une autre catégorie', appearance: 'Apparence',
    theme: 'Thème de fond', dark: 'Mode sombre', vibrant: 'Dégradé vibrant',
    light: 'Mode clair', sound: 'Son', effects: 'Effets sonores',
    music: 'Musique de fond', language: 'Langue', save: 'Terminé',
    audioHint: 'Les aperçus audio sont disponibles dans la version web.',
    configure: 'Prépare ta partie', categoryLabel: 'Catégorie de quiz',
    difficulty: 'Difficulté', easy: 'Facile · points ×1', medium: 'Moyen · points ×2',
    hard: 'Difficile · points ×3', gameMode: 'Mode de jeu',
    classic: 'Classique · 10 questions', blitz: 'Défi chrono · 60 secondes',
    survival: 'Survie · la partie s’arrête après 3 erreurs', startGame: 'Commencer',
    roundComplete: 'Manche terminée !', timeUp: 'Temps écoulé !', survivalOver: 'Trois mauvaises réponses !',
    remaining: 'erreurs', seconds: 's',
    progress: 'Progression', streak: 'série', accuracy: 'Précision', bestStreak: 'Meilleure série',
    highScores: 'Meilleurs scores locaux', noScores: 'Termine une manche pour enregistrer ton premier score.',
    storageError: 'Impossible d’enregistrer les scores locaux', newRecord: 'Nouveau record !',
    easyLabel: 'Facile', mediumLabel: 'Moyen', hardLabel: 'Difficile',
    classicLabel: 'Classique', blitzLabel: 'Défi chrono', survivalLabel: 'Survie',
  },
} as const;

const categories: Category[] = [
  {
    id: 'sports',
    name: { en: 'Sports', es: 'Deportes', fr: 'Sports' },
    description: { en: 'Big games & legends', es: 'Grandes partidos y leyendas', fr: 'Grands matchs et légendes' },
    emoji: '🏆',
    tint: '#382E51',
    questions: [
      { prompt: { en: 'How many players are on a soccer team on the field?', es: '¿Cuántos jugadores tiene un equipo de fútbol en el campo?', fr: 'Combien de joueurs une équipe de football compte-t-elle sur le terrain ?' }, options: { en: ['9', '10', '11', '12'], es: ['9', '10', '11', '12'], fr: ['9', '10', '11', '12'] }, answer: 2 },
      { prompt: { en: 'Which country has won the most FIFA World Cups?', es: '¿Qué país ha ganado más Copas Mundiales de la FIFA?', fr: 'Quel pays a remporté le plus de Coupes du monde de la FIFA ?' }, options: { en: ['Germany', 'Brazil', 'Italy', 'Argentina'], es: ['Alemania', 'Brasil', 'Italia', 'Argentina'], fr: ['Allemagne', 'Brésil', 'Italie', 'Argentine'] }, answer: 1 },
      { prompt: { en: 'In tennis, what word means a score of zero?', es: 'En tenis, ¿qué palabra significa cero puntos?', fr: 'Au tennis, quel mot signifie un score de zéro ?' }, options: { en: ['Nil', 'Love', 'Duck', 'Blank'], es: ['Nada', 'Love', 'Pato', 'Cero'], fr: ['Zéro', 'Love', 'Canard', 'Blanc'] }, answer: 1 },
    ],
  },
  {
    id: 'science',
    name: { en: 'Science', es: 'Ciencia', fr: 'Sciences' },
    description: { en: 'Curious facts & discoveries', es: 'Curiosidades y descubrimientos', fr: 'Faits curieux et découvertes' },
    emoji: '🔬',
    tint: '#263F4B',
    questions: [
      { prompt: { en: 'Which planet is known as the Red Planet?', es: '¿Qué planeta se conoce como el Planeta Rojo?', fr: 'Quelle planète est surnommée la planète rouge ?' }, options: { en: ['Venus', 'Mars', 'Jupiter', 'Mercury'], es: ['Venus', 'Marte', 'Júpiter', 'Mercurio'], fr: ['Vénus', 'Mars', 'Jupiter', 'Mercure'] }, answer: 1 },
      { prompt: { en: 'What is the chemical symbol for gold?', es: '¿Cuál es el símbolo químico del oro?', fr: 'Quel est le symbole chimique de l’or ?' }, options: { en: ['Go', 'Gd', 'Au', 'Ag'], es: ['Go', 'Gd', 'Au', 'Ag'], fr: ['Go', 'Gd', 'Au', 'Ag'] }, answer: 2 },
      { prompt: { en: 'How many bones are in the adult human body?', es: '¿Cuántos huesos tiene el cuerpo humano adulto?', fr: 'Combien d’os compte le corps humain adulte ?' }, options: { en: ['106', '206', '306', '406'], es: ['106', '206', '306', '406'], fr: ['106', '206', '306', '406'] }, answer: 1 },
    ],
  },
  {
    id: 'movies',
    name: { en: 'Pop Culture', es: 'Cultura pop', fr: 'Culture pop' },
    description: { en: 'Movies, music & famous faces', es: 'Cine, música y caras conocidas', fr: 'Films, musique et célébrités' },
    emoji: '🍿',
    tint: '#4A3045',
    questions: [
      { prompt: { en: 'Which film features a time-traveling DeLorean?', es: '¿En qué película aparece un DeLorean que viaja en el tiempo?', fr: 'Dans quel film voit-on une DeLorean qui voyage dans le temps ?' }, options: { en: ['Blade Runner', 'The Matrix', 'Back to the Future', 'Inception'], es: ['Blade Runner', 'The Matrix', 'Volver al futuro', 'Origen'], fr: ['Blade Runner', 'Matrix', 'Retour vers le futur', 'Inception'] }, answer: 2 },
      { prompt: { en: 'What is the name of the cowboy in Toy Story?', es: '¿Cómo se llama el vaquero de Toy Story?', fr: 'Comment s’appelle le cow-boy de Toy Story ?' }, options: { en: ['Buzz', 'Woody', 'Andy', 'Rex'], es: ['Buzz', 'Woody', 'Andy', 'Rex'], fr: ['Buzz', 'Woody', 'Andy', 'Rex'] }, answer: 1 },
      { prompt: { en: 'Which movie features the song “Let It Go”?', es: '¿En qué película aparece la canción «Libre soy»?', fr: 'Dans quel film entend-on la chanson « Libérée, délivrée » ?' }, options: { en: ['Moana', 'Tangled', 'Frozen', 'Brave'], es: ['Vaiana', 'Enredados', 'Frozen', 'Brave'], fr: ['Vaiana', 'Raiponce', 'La Reine des neiges', 'Rebelle'] }, answer: 2 },
    ],
  },
  {
    id: 'general',
    name: { en: 'General Knowledge', es: 'Cultura general', fr: 'Culture générale' },
    description: { en: 'A little bit of everything', es: 'Un poco de todo', fr: 'Un peu de tout' },
    emoji: '💡',
    tint: '#30463F',
    questions: [
      { prompt: { en: 'What is the largest ocean on Earth?', es: '¿Cuál es el océano más grande de la Tierra?', fr: 'Quel est le plus grand océan de la Terre ?' }, options: { en: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], es: ['Atlántico', 'Índico', 'Ártico', 'Pacífico'], fr: ['Atlantique', 'Indien', 'Arctique', 'Pacifique'] }, answer: 3 },
      { prompt: { en: 'What is the capital city of Japan?', es: '¿Cuál es la capital de Japón?', fr: 'Quelle est la capitale du Japon ?' }, options: { en: ['Kyoto', 'Tokyo', 'Osaka', 'Sapporo'], es: ['Kioto', 'Tokio', 'Osaka', 'Sapporo'], fr: ['Kyoto', 'Tokyo', 'Osaka', 'Sapporo'] }, answer: 1 },
      { prompt: { en: 'Which is the longest river in South America?', es: '¿Cuál es el río más largo de América del Sur?', fr: 'Quel est le plus long fleuve d’Amérique du Sud ?' }, options: { en: ['Amazon', 'Orinoco', 'Paraná', 'São Francisco'], es: ['Amazonas', 'Orinoco', 'Paraná', 'São Francisco'], fr: ['Amazone', 'Orénoque', 'Paraná', 'São Francisco'] }, answer: 0 },
      { prompt: { en: 'What is the fastest land animal?', es: '¿Cuál es el animal terrestre más rápido?', fr: 'Quel est l’animal terrestre le plus rapide ?' }, options: { en: ['Lion', 'Cheetah', 'Horse', 'Greyhound'], es: ['León', 'Guepardo', 'Caballo', 'Galgo'], fr: ['Lion', 'Guépard', 'Cheval', 'Lévrier'] }, answer: 1 },
      { prompt: { en: 'What is the largest animal on Earth?', es: '¿Cuál es el animal más grande de la Tierra?', fr: 'Quel est le plus grand animal de la Terre ?' }, options: { en: ['African elephant', 'Whale shark', 'Blue whale', 'Giraffe'], es: ['Elefante africano', 'Tiburón ballena', 'Ballena azul', 'Jirafa'], fr: ['Éléphant d’Afrique', 'Requin-baleine', 'Baleine bleue', 'Girafe'] }, answer: 2 },
      { prompt: { en: 'What do bees collect from flowers to make honey?', es: '¿Qué recogen las abejas de las flores para hacer miel?', fr: 'Que récoltent les abeilles sur les fleurs pour faire du miel ?' }, options: { en: ['Nectar', 'Dew', 'Sap', 'Pollen only'], es: ['Néctar', 'Rocío', 'Savia', 'Solo polen'], fr: ['Nectar', 'Rosée', 'Sève', 'Du pollen uniquement'] }, answer: 0 },
    ],
  },
  {
    id: 'history',
    name: { en: 'History', es: 'Historia', fr: 'Histoire' },
    description: { en: 'People & moments from the past', es: 'Personas y momentos del pasado', fr: 'Personnages et moments du passé' },
    emoji: '🏺',
    tint: '#4A3B30',
    questions: [
      { prompt: { en: 'Which ancient civilization built Machu Picchu?', es: '¿Qué civilización antigua construyó Machu Picchu?', fr: 'Quelle civilisation antique a construit le Machu Picchu ?' }, options: { en: ['Maya', 'Inca', 'Aztec', 'Roman'], es: ['Maya', 'Inca', 'Azteca', 'Romana'], fr: ['Maya', 'Inca', 'Aztèque', 'Romaine'] }, answer: 1 },
      { prompt: { en: 'In which year did the first Moon landing happen?', es: '¿En qué año tuvo lugar el primer alunizaje?', fr: 'En quelle année a eu lieu le premier alunissage ?' }, options: { en: ['1959', '1965', '1969', '1972'], es: ['1959', '1965', '1969', '1972'], fr: ['1959', '1965', '1969', '1972'] }, answer: 2 },
      { prompt: { en: 'The Great Wall is in which country?', es: '¿En qué país se encuentra la Gran Muralla?', fr: 'Dans quel pays se trouve la Grande Muraille ?' }, options: { en: ['India', 'China', 'Japan', 'Mongolia'], es: ['India', 'China', 'Japón', 'Mongolia'], fr: ['Inde', 'Chine', 'Japon', 'Mongolie'] }, answer: 1 },
    ],
  },
];

function translatedQuestion(
  en: string,
  es: string,
  fr: string,
  enOptions: string[],
  esOptions: string[],
  frOptions: string[],
  answer: number,
): Question {
  return {
    prompt: { en, es, fr },
    options: { en: enOptions, es: esOptions, fr: frOptions },
    answer,
  };
}

const additionalQuestions: Record<Category['id'], Question[]> = {
  sports: [
    translatedQuestion('How many players from one team are on a basketball court?', '¿Cuántos jugadores de un equipo hay en la cancha de baloncesto?', 'Combien de joueurs d’une équipe sont sur un terrain de basket ?', ['4', '5', '6', '7'], ['4', '5', '6', '7'], ['4', '5', '6', '7'], 1),
    translatedQuestion('How many rings are on the Olympic flag?', '¿Cuántos anillos tiene la bandera olímpica?', 'Combien d’anneaux compte le drapeau olympique ?', ['4', '5', '6', '7'], ['4', '5', '6', '7'], ['4', '5', '6', '7'], 1),
    translatedQuestion('What is the standard Olympic swimming pool length?', '¿Cuál es la longitud de una piscina olímpica?', 'Quelle est la longueur d’une piscine olympique ?', ['25 metres', '40 metres', '50 metres', '100 metres'], ['25 metros', '40 metros', '50 metros', '100 metros'], ['25 mètres', '40 mètres', '50 mètres', '100 mètres'], 2),
    translatedQuestion('On what surface is Wimbledon traditionally played?', '¿Sobre qué superficie se juega tradicionalmente Wimbledon?', 'Sur quelle surface joue-t-on traditionnellement à Wimbledon ?', ['Clay', 'Grass', 'Hard court', 'Sand'], ['Tierra batida', 'Hierba', 'Pista dura', 'Arena'], ['Terre battue', 'Gazon', 'Dur', 'Sable'], 1),
    translatedQuestion('How many points is a free throw worth in basketball?', '¿Cuántos puntos vale un tiro libre en baloncesto?', 'Combien de points vaut un lancer franc au basket ?', ['1', '2', '3', '4'], ['1', '2', '3', '4'], ['1', '2', '3', '4'], 0),
    translatedQuestion('In golf, what is one stroke under par called?', 'En golf, ¿cómo se llama un golpe bajo par?', 'Au golf, comment appelle-t-on un coup sous le par ?', ['Eagle', 'Birdie', 'Bogey', 'Albatross'], ['Eagle', 'Birdie', 'Bogey', 'Albatros'], ['Eagle', 'Birdie', 'Bogey', 'Albatros'], 1),
    translatedQuestion('What shape is a boxing ring?', '¿Qué forma tiene un ring de boxeo?', 'Quelle est la forme d’un ring de boxe ?', ['Circle', 'Triangle', 'Square', 'Octagon'], ['Círculo', 'Triángulo', 'Cuadrado', 'Octágono'], ['Cercle', 'Triangle', 'Carré', 'Octogone'], 2),
  ],
  science: [
    translatedQuestion('What is the star at the centre of our solar system?', '¿Qué estrella está en el centro de nuestro sistema solar?', 'Quelle étoile se trouve au centre de notre système solaire ?', ['Sirius', 'The Sun', 'Polaris', 'Vega'], ['Sirio', 'El Sol', 'Polaris', 'Vega'], ['Sirius', 'Le Soleil', 'Polaris', 'Véga'], 1),
    translatedQuestion('At what temperature does water boil at sea level?', '¿A qué temperatura hierve el agua al nivel del mar?', 'À quelle température l’eau bout-elle au niveau de la mer ?', ['50°C', '75°C', '100°C', '150°C'], ['50°C', '75°C', '100°C', '150°C'], ['50°C', '75°C', '100°C', '150°C'], 2),
    translatedQuestion('What is the chemical symbol for oxygen?', '¿Cuál es el símbolo químico del oxígeno?', 'Quel est le symbole chimique de l’oxygène ?', ['Ox', 'O', 'Og', 'Oy'], ['Ox', 'O', 'Og', 'Oy'], ['Ox', 'O', 'Og', 'Oy'], 1),
    translatedQuestion('What natural phenomenon is a sudden electrostatic discharge?', '¿Qué fenómeno natural es una descarga electrostática repentina?', 'Quel phénomène naturel est une décharge électrostatique soudaine ?', ['Rainbow', 'Earthquake', 'Lightning', 'Aurora'], ['Arcoíris', 'Terremoto', 'Relámpago', 'Aurora'], ['Arc-en-ciel', 'Séisme', 'Éclair', 'Aurore'], 2),
    translatedQuestion('What shape is the DNA molecule commonly described as?', '¿Qué forma se atribuye normalmente a la molécula de ADN?', 'Quelle forme attribue-t-on généralement à la molécule d’ADN ?', ['Single ring', 'Double helix', 'Cube', 'Flat sheet'], ['Anillo simple', 'Doble hélice', 'Cubo', 'Lámina plana'], ['Anneau simple', 'Double hélice', 'Cube', 'Feuille plate'], 1),
    translatedQuestion('What is Earth’s natural satellite?', '¿Cuál es el satélite natural de la Tierra?', 'Quel est le satellite naturel de la Terre ?', ['Mars', 'The Moon', 'Titan', 'The Sun'], ['Marte', 'La Luna', 'Titán', 'El Sol'], ['Mars', 'La Lune', 'Titan', 'Le Soleil'], 1),
    translatedQuestion('What process lets plants use sunlight to make food?', '¿Qué proceso permite a las plantas usar la luz solar para producir alimento?', 'Quel processus permet aux plantes d’utiliser la lumière pour produire leur nourriture ?', ['Respiration', 'Photosynthesis', 'Fermentation', 'Digestion'], ['Respiración', 'Fotosíntesis', 'Fermentación', 'Digestión'], ['Respiration', 'Photosynthèse', 'Fermentation', 'Digestion'], 1),
  ],
  movies: [
    translatedQuestion('What is the name of the wizarding school in Harry Potter?', '¿Cómo se llama la escuela de magia de Harry Potter?', 'Comment s’appelle l’école de magie dans Harry Potter ?', ['Hogwarts', 'Narnia', 'Camelot', 'Nevermore'], ['Hogwarts', 'Narnia', 'Camelot', 'Nevermore'], ['Poudlard', 'Narnia', 'Camelot', 'Nevermore'], 0),
    translatedQuestion('Which video game character is Nintendo’s famous plumber?', '¿Qué personaje de videojuegos es el famoso fontanero de Nintendo?', 'Quel personnage de jeu vidéo est le célèbre plombier de Nintendo ?', ['Sonic', 'Mario', 'Link', 'Kirby'], ['Sonic', 'Mario', 'Link', 'Kirby'], ['Sonic', 'Mario', 'Link', 'Kirby'], 1),
    translatedQuestion('Which band released the album Abbey Road?', '¿Qué banda publicó el álbum Abbey Road?', 'Quel groupe a sorti l’album Abbey Road ?', ['The Rolling Stones', 'Queen', 'The Beatles', 'ABBA'], ['The Rolling Stones', 'Queen', 'The Beatles', 'ABBA'], ['The Rolling Stones', 'Queen', 'The Beatles', 'ABBA'], 2),
    translatedQuestion('What is the name of the Star Wars droid that is often with C-3PO?', '¿Cómo se llama el droide de Star Wars que suele acompañar a C-3PO?', 'Comment s’appelle le droïde de Star Wars qui accompagne souvent C-3PO ?', ['BB-8', 'R2-D2', 'K-2SO', 'D-O'], ['BB-8', 'R2-D2', 'K-2SO', 'D-O'], ['BB-8', 'R2-D2', 'K-2SO', 'D-O'], 1),
    translatedQuestion('Which Pokémon is known for its electric powers and yellow fur?', '¿Qué Pokémon es conocido por sus poderes eléctricos y su pelaje amarillo?', 'Quel Pokémon est connu pour ses pouvoirs électriques et son pelage jaune ?', ['Eevee', 'Pikachu', 'Charmander', 'Meowth'], ['Eevee', 'Pikachu', 'Charmander', 'Meowth'], ['Évoli', 'Pikachu', 'Salamèche', 'Miaouss'], 1),
    translatedQuestion('Which superhero is known for climbing walls and shooting webs?', '¿Qué superhéroe trepa paredes y lanza telarañas?', 'Quel super-héros grimpe aux murs et lance des toiles ?', ['Batman', 'Spider-Man', 'Thor', 'Iron Man'], ['Batman', 'Spider-Man', 'Thor', 'Iron Man'], ['Batman', 'Spider-Man', 'Thor', 'Iron Man'], 1),
    translatedQuestion('What is the fictional African nation ruled by Black Panther?', '¿Cómo se llama la nación africana ficticia gobernada por Black Panther?', 'Comment s’appelle la nation africaine fictive dirigée par Black Panther ?', ['Genovia', 'Wakanda', 'Zamunda', 'Latveria'], ['Genovia', 'Wakanda', 'Zamunda', 'Latveria'], ['Genovia', 'Wakanda', 'Zamunda', 'Latveria'], 1),
  ],
  general: [
    translatedQuestion('What is the currency of Japan?', '¿Cuál es la moneda de Japón?', 'Quelle est la monnaie du Japon ?', ['Won', 'Yen', 'Yuan', 'Rupee'], ['Won', 'Yen', 'Yuan', 'Rupia'], ['Won', 'Yen', 'Yuan', 'Roupie'], 1),
    translatedQuestion('How many continents are commonly taught in the seven-continent model?', '¿Cuántos continentes contempla el modelo habitual de siete continentes?', 'Combien de continents compte le modèle courant à sept continents ?', ['5', '6', '7', '8'], ['5', '6', '7', '8'], ['5', '6', '7', '8'], 2),
    translatedQuestion('Which chess piece can move any number of squares in a straight line?', '¿Qué pieza de ajedrez puede avanzar cualquier número de casillas en línea recta?', 'Quelle pièce d’échecs peut avancer d’autant de cases qu’elle le souhaite en ligne droite ?', ['King', 'Knight', 'Queen', 'Pawn'], ['Rey', 'Caballo', 'Dama', 'Peón'], ['Roi', 'Cavalier', 'Reine', 'Pion'], 2),
    translatedQuestion('Which three colours of light combine to make white on a screen?', '¿Qué tres colores de luz se combinan para formar el blanco en una pantalla?', 'Quelles trois couleurs de lumière se combinent pour former le blanc sur un écran ?', ['Red, green, blue', 'Red, yellow, blue', 'Cyan, magenta, yellow', 'Black, white, grey'], ['Rojo, verde, azul', 'Rojo, amarillo, azul', 'Cian, magenta, amarillo', 'Negro, blanco, gris'], ['Rouge, vert, bleu', 'Rouge, jaune, bleu', 'Cyan, magenta, jaune', 'Noir, blanc, gris'], 0),
  ],
  history: [
    translatedQuestion('The Great Pyramid of Giza is in which country?', '¿En qué país se encuentra la Gran Pirámide de Guiza?', 'Dans quel pays se trouve la grande pyramide de Gizeh ?', ['Greece', 'Egypt', 'Mexico', 'Iraq'], ['Grecia', 'Egipto', 'México', 'Irak'], ['Grèce', 'Égypte', 'Mexique', 'Irak'], 1),
    translatedQuestion('In what year was the United States Declaration of Independence adopted?', '¿En qué año se adoptó la Declaración de Independencia de Estados Unidos?', 'En quelle année la Déclaration d’indépendance des États-Unis a-t-elle été adoptée ?', ['1492', '1776', '1812', '1865'], ['1492', '1776', '1812', '1865'], ['1492', '1776', '1812', '1865'], 1),
    translatedQuestion('Joan of Arc is a national heroine of which country?', '¿De qué país es heroína nacional Juana de Arco?', 'De quel pays Jeanne d’Arc est-elle une héroïne nationale ?', ['France', 'Spain', 'England', 'Italy'], ['Francia', 'España', 'Inglaterra', 'Italia'], ['France', 'Espagne', 'Angleterre', 'Italie'], 0),
    translatedQuestion('The Renaissance began in which country?', '¿En qué país comenzó el Renacimiento?', 'Dans quel pays la Renaissance a-t-elle commencé ?', ['France', 'Italy', 'Portugal', 'Germany'], ['Francia', 'Italia', 'Portugal', 'Alemania'], ['France', 'Italie', 'Portugal', 'Allemagne'], 1),
    translatedQuestion('In which year did World War II end?', '¿En qué año terminó la Segunda Guerra Mundial?', 'En quelle année la Seconde Guerre mondiale s’est-elle terminée ?', ['1943', '1944', '1945', '1948'], ['1943', '1944', '1945', '1948'], ['1943', '1944', '1945', '1948'], 2),
    translatedQuestion('Cleopatra was the ruler of which ancient kingdom?', '¿De qué antiguo reino fue gobernante Cleopatra?', 'De quel ancien royaume Cléopâtre était-elle la souveraine ?', ['Persia', 'Egypt', 'Greece', 'Carthage'], ['Persia', 'Egipto', 'Grecia', 'Cartago'], ['Perse', 'Égypte', 'Grèce', 'Carthage'], 1),
    translatedQuestion('Who was the first president of the United States?', '¿Quién fue el primer presidente de Estados Unidos?', 'Qui fut le premier président des États-Unis ?', ['Abraham Lincoln', 'John Adams', 'George Washington', 'Thomas Jefferson'], ['Abraham Lincoln', 'John Adams', 'George Washington', 'Thomas Jefferson'], ['Abraham Lincoln', 'John Adams', 'George Washington', 'Thomas Jefferson'], 2),
  ],
};

for (const category of categories) {
  category.questions.push(...additionalQuestions[category.id]);
}

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [gameStarted, setGameStarted] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [roundQuestions, setRoundQuestions] = useState<Question[]>([]);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [endReason, setEndReason] = useState<EndReason>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [timeRemaining, setTimeRemaining] = useState(20);
  const [timeTaken, setTimeTaken] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finalAccuracy, setFinalAccuracy] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [lastSetup, setLastSetup] = useState<LobbySetup | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>('dark');
  const [language, setLanguage] = useState<Language>('en');
  const [soundEffects, setSoundEffects] = useState(true);
  const [backgroundMusic, setBackgroundMusic] = useState(false);
  const audioContext = useRef<AudioContext | null>(null);
  const finishStarted = useRef(false);
  const gameSessionId = useRef(0);
  const answeredCountRef = useRef(0);
  const correctCountRef = useRef(0);
  const streakRef = useRef(0);
  const bestStreakRef = useRef(0);
  const scoreRef = useRef(0);
  const setupRef = useRef<LobbySetup | null>(null);
  const text = copy[language];

  const questions = roundQuestions;
  const question = questions[questionIndex];
  const lobbyCategoryNames: Record<string, string> = {
    sports: 'Sports',
    gaming: 'Gaming / Fortnite',
    music: 'Music',
    movies: 'Movies',
    general: 'General Knowledge',
    random: 'Random',
  };
  const activeCategoryLabel = setupRef.current
    ? lobbyCategoryNames[setupRef.current.categoryId] ?? selectedCategory?.name[language] ?? 'Random'
    : selectedCategory?.name[language];
  const activeSportLabel = setupRef.current?.sport
    ? ({ football: 'Football', basketball: 'Basketball', cricket: 'Cricket', rugby: 'Rugby', random: 'Random Sports' }[setupRef.current.sport] ?? setupRef.current.sport)
    : null;
  const timeLimit = difficulty === 'survival' ? 15 : 20;
  const progress = (timeRemaining / timeLimit) * 100;
  const pointsPerAnswer = difficulty === 'easy' ? 1 : difficulty === 'hard' ? 3 : difficulty === 'medium' ? 2 : 1;
  const themeGradient: [string, string, string] = theme === 'vibrant'
    ? ['#422080', '#A52B78', '#E5684C']
    : theme === 'light'
      ? ['#F3F1FF', '#FFFFFF', '#E9F3FF']
      : ['#17152C', '#211E3B', '#17152C'];
  const themeColors = theme === 'light'
    ? {
      text: '#24213A', muted: '#77738B', card: '#FFFFFF', cardText: '#24213A',
      option: '#FFFFFF', optionBorder: '#D8D4E8', optionText: '#24213A',
      score: '#FFF2C4', category: '#ECE8FF',
    }
    : {
      text: '#FFFFFF', muted: '#D0CDDF', card: '#FFFFFF', cardText: '#24213A',
      option: 'rgba(35, 29, 66, 0.72)', optionBorder: 'rgba(255,255,255,0.22)',
      optionText: '#FFFFFF', score: '#2D2948', category: '#ECE8FF',
    };
  const topLeaderboard = [...leaderboard].sort((first, second) => second.score - first.score).slice(0, 5);

  function getAudioContext() {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.AudioContext) {
      return null;
    }
    if (!audioContext.current || audioContext.current.state === 'closed') {
      audioContext.current = new window.AudioContext();
    }
    return audioContext.current;
  }

  function playSoundEffect() {
    if (!soundEffects) return;
    const context = getAudioContext();
    if (!context) return;
    void context.resume();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = 660;
    gain.gain.setValueAtTime(0.08, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.16);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.16);
  }

  useEffect(() => {
    if (!backgroundMusic || Platform.OS !== 'web') return;
    const context = getAudioContext();
    if (!context) return;
    void context.resume();
    let note = 0;
    const notes = [261.63, 329.63, 392, 329.63];
    const interval = setInterval(() => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = notes[note % notes.length];
      gain.gain.setValueAtTime(0.018, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.45);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.45);
      note += 1;
    }, 650);
    return () => clearInterval(interval);
  }, [backgroundMusic]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      AsyncStorage.getItem(LEADERBOARD_STORAGE_KEY),
      AsyncStorage.getItem(LEGACY_HIGH_SCORES_STORAGE_KEY),
    ])
      .then(async ([storedValue, legacyValue]) => {
        if (storedValue) {
          const parsed: unknown = JSON.parse(storedValue);
          if (!Array.isArray(parsed) || parsed.some((entry) => (
            typeof entry !== 'object' || entry === null ||
            typeof entry.name !== 'string' || typeof entry.category !== 'string' ||
            typeof entry.score !== 'number' || !Number.isFinite(entry.score) || entry.score < 0 ||
            typeof entry.savedAt !== 'number'
          ))) {
            throw new Error('Stored leaderboard has an invalid format.');
          }
          return (parsed as LeaderboardEntry[]).slice(0, 5);
        }
        if (!legacyValue) return [];
        const parsed: unknown = JSON.parse(legacyValue);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
          throw new Error('Stored high scores have an invalid format.');
        }
        const migratedEntries = Object.entries(parsed).map(([key, value], index) => {
          if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
            throw new Error('Stored high scores contain an invalid value.');
          }
          const [categoryId, oldDifficulty, oldMode] = key.split(':');
          const category = categories.find((item) => item.id === categoryId)?.name.en ?? categoryId;
          return {
            name: 'You',
            category: `${category} · ${oldDifficulty ?? 'mixed'} · ${oldMode ?? 'classic'}`,
            score: value,
            savedAt: Date.now() - index,
          };
        }).sort((first, second) => second.score - first.score).slice(0, 5);
        try {
          await AsyncStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(migratedEntries));
        } catch (error) {
          if (active) {
            setStorageError(`${text.storageError}: ${error instanceof Error ? error.message : String(error)}`);
          }
        }
        return migratedEntries;
      })
      .catch((error: unknown) => {
        if (active) {
          setStorageError(`${text.storageError}: ${error instanceof Error ? error.message : String(error)}`);
        }
        return [];
      })
      .then((entries) => {
      if (active) setLeaderboard(entries);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!gameStarted || finished || selectedAnswer !== null) return;
    const interval = setInterval(() => {
      setTimeTaken((elapsed) => elapsed + 1);
      setTimeRemaining((remaining) => Math.max(0, remaining - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [gameStarted, finished, questionIndex, selectedAnswer]);

  useEffect(() => {
    if (gameStarted && timeRemaining === 0 && selectedAnswer === null && !finished) {
      handleTimeout();
    }
  }, [gameStarted, timeRemaining, selectedAnswer, finished]);

  useEffect(() => {
    if (gameStarted && !finished) setTimeRemaining(timeLimit);
  }, [questionIndex]);

  useEffect(() => () => {
    if (audioContext.current && audioContext.current.state !== 'closed') {
      void audioContext.current.close();
    }
  }, []);

  function createQuestionQueue(setup: LobbySetup) {
    const categoryId = setup.categoryId === 'gaming' || setup.categoryId === 'music'
      ? 'movies'
      : setup.categoryId;
    const pool = setup.categoryId === 'random'
      ? categories.flatMap((category) => category.questions)
      : categories.find((category) => category.id === categoryId)?.questions ?? [];
    return [...pool].sort(() => Math.random() - 0.5).slice(0, setup.categoryId === 'random' ? pool.length : 10);
  }

  function startGame(setup: LobbySetup) {
    const categoryId = setup.categoryId === 'gaming' || setup.categoryId === 'music'
      ? 'movies'
      : setup.categoryId;
    const category = setup.categoryId === 'random'
      ? null
      : categories.find((item) => item.id === categoryId) ?? null;
    if (setup.categoryId !== 'random' && !category) {
      throw new Error(`No question pool exists for category "${setup.categoryId}".`);
    }
    gameSessionId.current += 1;
    finishStarted.current = false;
    setupRef.current = setup;
    setLastSetup(setup);
    setSelectedCategory(category);
    setDifficulty(setup.difficulty);
    setRoundQuestions(createQuestionQueue(setup));
    setGameStarted(true);
    setQuestionIndex(0);
    setSelectedAnswer(null);
    scoreRef.current = 0;
    setScore(0);
    setWrongCount(0);
    setStreak(0);
    setBestStreak(0);
    setAnsweredCount(0);
    setCorrectCount(0);
    setFinalAccuracy(0);
    setTimeTaken(0);
    setTimeRemaining(setup.difficulty === 'survival' ? 15 : 20);
    setFinished(false);
    setEndReason(null);
    answeredCountRef.current = 0;
    correctCountRef.current = 0;
    streakRef.current = 0;
    bestStreakRef.current = 0;
  }

  function chooseAnswer(optionIndex: number) {
    if (selectedAnswer !== null || !question) return;
    playSoundEffect();
    setSelectedAnswer(optionIndex);
    answeredCountRef.current += 1;
    setAnsweredCount(answeredCountRef.current);
    if (optionIndex === question.answer) {
      correctCountRef.current += 1;
      setCorrectCount(correctCountRef.current);
      streakRef.current += 1;
      bestStreakRef.current = Math.max(bestStreakRef.current, streakRef.current);
      setStreak(streakRef.current);
      setBestStreak(bestStreakRef.current);
      scoreRef.current += pointsPerAnswer;
      setScore(scoreRef.current);
    } else {
      streakRef.current = 0;
      setStreak(0);
      setWrongCount((count) => count + 1);
      if (difficulty === 'survival') {
        void finishGame('lose');
      }
    }
  }

  async function finishGame(reason: Exclude<EndReason, null>) {
    if (finishStarted.current) return;
    finishStarted.current = true;
    const finishingSessionId = gameSessionId.current;
    setEndReason(reason);
    setFinished(true);
    const accuracy = answeredCountRef.current === 0
      ? 0
      : Math.round((correctCountRef.current / answeredCountRef.current) * 100);
    setFinalAccuracy(accuracy);
    try {
      const entry: LeaderboardEntry = {
        name: 'You',
        category: [activeCategoryLabel ?? 'Random', activeSportLabel].filter(Boolean).join(' · '),
        score: scoreRef.current,
        savedAt: Date.now(),
      };
      const updatedEntries = [...leaderboard, entry]
        .sort((first, second) => second.score - first.score)
        .slice(0, 5);
      await AsyncStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(updatedEntries));
      if (gameSessionId.current === finishingSessionId) setLeaderboard(updatedEntries);
      setStorageError(null);
    } catch (error) {
      if (gameSessionId.current === finishingSessionId) {
        setStorageError(`${text.storageError}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  function handleTimeout() {
    if (finishStarted.current || selectedAnswer !== null) return;
    answeredCountRef.current += 1;
    setAnsweredCount(answeredCountRef.current);
    setWrongCount((count) => count + 1);
    streakRef.current = 0;
    setStreak(0);
    if (difficulty === 'survival') {
      void finishGame('lose');
    } else {
      nextQuestion();
    }
  }

  function nextQuestion() {
    if (questionIndex >= questions.length - 1) {
      void finishGame('win');
      return;
    }
    setQuestionIndex((currentIndex) => currentIndex + 1);
    setSelectedAnswer(null);
    setTimeRemaining(timeLimit);
  }

  function returnToLobby() {
    setGameStarted(false);
    gameSessionId.current += 1;
    finishStarted.current = false;
    setupRef.current = null;
    setSelectedCategory(null);
    setFinished(false);
    setSelectedAnswer(null);
    setQuestionIndex(0);
    setEndReason(null);
    setRoundQuestions([]);
  }

  function openSettings() {
    setSettingsOpen(true);
  }

  function closeSettings() {
    setSettingsOpen(false);
  }

  return (
    <SafeAreaView style={[styles.safeArea, theme === 'light' && styles.lightSafeArea]}>
      <StatusBar style={theme === 'light' ? 'dark' : 'light'} />
      <LinearGradient colors={themeGradient} style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.brand, { color: themeColors.text }]}>BrainBites</Text>
            <Text style={[styles.tagline, { color: themeColors.muted }]}>
              {settingsOpen
                ? text.settings
                : activeCategoryLabel
                  ? `${selectedCategory?.emoji ?? '🎲'}  ${activeCategoryLabel}`
                  : text.daily}
            </Text>
          </View>
          {gameStarted && !settingsOpen && (
            <View style={[styles.scorePill, { backgroundColor: themeColors.score }]}>
              <Text style={styles.scoreText}>{score} pts</Text>
            </View>
          )}
          {!gameStarted && !settingsOpen && (
            <Pressable
              accessibilityRole="button"
              onPress={openSettings}
              style={({ pressed }) => [styles.settingsButton, pressed && styles.buttonPressed]}
            >
              <Text style={styles.settingsButtonText}>⚙  {text.settings}</Text>
            </Pressable>
          )}
        </View>

        {settingsOpen ? (
          <ScrollView
            contentContainerStyle={styles.settingsContent}
            showsVerticalScrollIndicator={false}
          >
            <Pressable
              accessibilityRole="button"
              onPress={closeSettings}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>‹  {text.home}</Text>
            </Pressable>
            <Text style={[styles.lobbyTitle, { color: themeColors.text }]}>{text.settings}</Text>

            <View style={styles.settingsSection}>
              <Text style={[styles.settingsSectionTitle, { color: themeColors.text }]}>{text.appearance}</Text>
              <Text style={[styles.settingsLabel, { color: themeColors.muted }]}>{text.theme}</Text>
              {([
                ['dark', text.dark],
                ['vibrant', text.vibrant],
                ['light', text.light],
              ] as const).map(([value, label]) => (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected: theme === value }}
                  key={value}
                  onPress={() => setTheme(value)}
                  style={[
                    styles.settingOption,
                    { backgroundColor: themeColors.option, borderColor: themeColors.optionBorder },
                    theme === value && styles.settingOptionSelected,
                  ]}
                >
                  <Text style={[styles.settingOptionText, { color: themeColors.optionText }]}>{label}</Text>
                  <Text style={styles.settingCheck}>{theme === value ? '●' : '○'}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.settingsSection}>
              <Text style={[styles.settingsSectionTitle, { color: themeColors.text }]}>{text.sound}</Text>
              <View style={[styles.settingRow, { backgroundColor: themeColors.option, borderColor: themeColors.optionBorder }]}>
                <Text style={[styles.settingOptionText, { color: themeColors.optionText }]}>{text.effects}</Text>
                <Switch value={soundEffects} onValueChange={setSoundEffects} />
              </View>
              <View style={[styles.settingRow, { backgroundColor: themeColors.option, borderColor: themeColors.optionBorder }]}>
                <Text style={[styles.settingOptionText, { color: themeColors.optionText }]}>{text.music}</Text>
                <Switch
                  value={backgroundMusic}
                  onValueChange={(enabled) => {
                    if (enabled) {
                      const context = getAudioContext();
                      if (context) void context.resume();
                    }
                    setBackgroundMusic(enabled);
                  }}
                />
              </View>
              {Platform.OS !== 'web' && (
                <Text style={[styles.settingsHint, { color: themeColors.muted }]}>
                  {text.audioHint}
                </Text>
              )}
            </View>

            <View style={styles.settingsSection}>
              <Text style={[styles.settingsSectionTitle, { color: themeColors.text }]}>{text.language}</Text>
              <View style={styles.languageOptions}>
                {([
                  ['en', 'English'],
                  ['es', 'Español'],
                  ['fr', 'Français'],
                ] as const).map(([value, label]) => (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected: language === value }}
                    key={value}
                    onPress={() => setLanguage(value)}
                    style={[
                      styles.languageOption,
                      { backgroundColor: themeColors.option, borderColor: themeColors.optionBorder },
                      language === value && styles.settingOptionSelected,
                    ]}
                  >
                    <Text style={[styles.settingOptionText, { color: themeColors.optionText }]}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={closeSettings}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
            >
              <Text style={styles.primaryButtonText}>{text.save}</Text>
            </Pressable>
          </ScrollView>
        ) : !gameStarted ? (
          <Lobby onStartGame={startGame} />
        ) : question ? (
          <>
            <Pressable
              accessibilityRole="button"
              onPress={returnToLobby}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>‹  {text.home}</Text>
            </Pressable>
            <View style={styles.progressMeta}>
              <Text style={[styles.progressLabel, { color: themeColors.muted }]}>
                {text.question} {questionIndex + 1} / {questions.length} · {timeRemaining} {text.seconds}
              </Text>
              {streak >= 3 && (
                <View style={styles.streakBadge}>
                  <Text style={styles.streakBadgeText}>
                    🔥 {streak} {text.streak}
                  </Text>
                </View>
              )}
            </View>

            <View
              accessibilityRole="progressbar"
              accessibilityValue={{
                min: 0,
                max: timeLimit,
                now: timeRemaining,
              }}
              style={styles.progressTrack}
            >
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>

            <View style={styles.questionCard}>
              <View style={styles.categoryPill}>
                <Text style={styles.categoryText}>
                  {activeCategoryLabel ?? 'Random'}
                  {activeSportLabel ? ` · ${activeSportLabel}` : ''}
                </Text>
              </View>
              <Text style={styles.questionNumber}>
                {text.question} {questionIndex + 1}
                {` ${language === 'en' ? 'of' : language === 'es' ? 'de' : 'sur'} ${questions.length}`}
              </Text>
                <Text style={styles.prompt}>{question.prompt[language]}</Text>
            </View>

            <View style={styles.answers}>
              {question.options[language].map((option, optionIndex) => {
                const isSelected = selectedAnswer === optionIndex;
                const isCorrect = selectedAnswer !== null && optionIndex === question.answer;
                const isWrong = isSelected && optionIndex !== question.answer;

                return (
                  <Pressable
                    accessibilityRole="button"
                    key={option}
                    onPress={() => chooseAnswer(optionIndex)}
                    style={({ pressed }) => [
                      styles.answerButton,
                      { backgroundColor: themeColors.option, borderColor: themeColors.optionBorder },
                      isCorrect && styles.correctAnswer,
                      isWrong && styles.wrongAnswer,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.answerLetter,
                        isCorrect && styles.correctLetter,
                        isWrong && styles.wrongLetter,
                      ]}
                    >
                      <Text style={styles.answerLetterText}>
                        {String.fromCharCode(65 + optionIndex)}
                      </Text>
                    </View>
                    <Text style={[styles.answerText, { color: themeColors.optionText }]}>{option}</Text>
                  </Pressable>
                );
              })}
            </View>

            {selectedAnswer !== null && (
              <Pressable
                accessibilityRole="button"
                onPress={nextQuestion}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                <Text style={styles.primaryButtonText}>
                  {questionIndex === questions.length - 1 ? text.seeResults : text.next}
                </Text>
              </Pressable>
            )}
          </>
        ) : null}
      </LinearGradient>
      <Modal visible={gameStarted && finished} transparent animationType="fade" onRequestClose={returnToLobby}>
        <View style={styles.modalBackdrop}>
          <View style={styles.gameOverCard}>
            <Text style={[styles.gameOverTitle, endReason === 'win' ? styles.winTitle : styles.loseTitle]}>
              {endReason === 'win' ? 'WIN!' : 'LOSE'}
            </Text>
            <Text style={styles.gameOverScore}>{score} pts</Text>
            <View style={styles.gameOverStats}>
              {[
                ['Total Score', score],
                ['Correct Answers', correctCount],
                ['Wrong Answers', wrongCount],
                ['Accuracy', `${finalAccuracy}%`],
                ['Best Streak', bestStreak],
                ['Time Taken', `${timeTaken} ${text.seconds}`],
              ].map(([label, value]) => (
                <View key={String(label)} style={styles.gameOverStat}>
                  <Text style={styles.gameOverStatValue}>{value}</Text>
                  <Text style={styles.gameOverStatLabel}>{label}</Text>
                </View>
              ))}
            </View>
            <View style={styles.leaderboardCard}>
              <Text style={styles.leaderboardTitle}>TOP 5 PLAYERS</Text>
              {topLeaderboard.length === 0 ? (
                <Text style={styles.leaderboardEmpty}>{text.noScores}</Text>
              ) : topLeaderboard.map((entry, index) => (
                <View key={`${entry.savedAt}-${index}`} style={styles.leaderboardRow}>
                  <Text style={[styles.leaderboardRank, index < 3 && styles[`rank${index + 1}` as 'rank1' | 'rank2' | 'rank3']]}>
                    {['🥇', '🥈', '🥉'][index] ?? `${index + 1}.`}
                  </Text>
                  <Text numberOfLines={1} style={styles.leaderboardName}>{entry.name} · {entry.category}</Text>
                  <Text style={styles.leaderboardScore}>{entry.score}</Text>
                </View>
              ))}
              {storageError && <Text accessibilityRole="alert" style={styles.storageError}>{storageError}</Text>}
            </View>
            <View style={styles.modalActions}>
              <Pressable accessibilityRole="button" onPress={() => lastSetup && startGame(lastSetup)} style={styles.modalPrimaryButton}>
                <Text style={styles.modalPrimaryText}>{text.playAgain}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={returnToLobby} style={styles.modalSecondaryButton}>
                <Text style={styles.modalSecondaryText}>Change Settings</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={returnToLobby} style={styles.modalHomeButton}>
                <Text style={styles.modalHomeText}>{text.home}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#17152C',
  },
  lightSafeArea: {
    backgroundColor: '#F3F1FF',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  brand: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  tagline: {
    color: '#AAA6C4',
    fontSize: 13,
    marginTop: 2,
  },
  scorePill: {
    backgroundColor: '#2D2948',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  scoreText: {
    color: '#FFD75E',
    fontWeight: '800',
  },
  settingsButton: {
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  settingsButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  lobbyContent: {
    paddingBottom: 24,
  },
  settingsContent: {
    paddingBottom: 28,
  },
  settingsSection: {
    marginTop: 22,
  },
  settingsSectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 10,
  },
  settingsLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  settingsHint: {
    fontSize: 12,
    marginTop: 8,
  },
  settingOption: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  settingOptionSelected: {
    borderColor: '#FF6B77',
    borderWidth: 2,
  },
  settingOptionText: {
    fontSize: 14,
    fontWeight: '700',
  },
  settingCheck: {
    color: '#FF6B77',
    fontSize: 17,
    fontWeight: '800',
  },
  settingRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  languageOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  languageOption: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 8,
  },
  eyebrow: {
    color: '#FFD75E',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.8,
    marginTop: 6,
  },
  lobbyTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 39,
    marginTop: 8,
  },
  lobbySubtitle: {
    color: '#AAA6C4',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
    marginBottom: 22,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  categoryCard: {
    width: '48%',
    minHeight: 166,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 20,
    padding: 15,
  },
  selectedCategoryCard: {
    borderWidth: 3,
    borderColor: '#FF6B77',
  },
  categoryEmoji: {
    fontSize: 28,
    marginBottom: 10,
  },
  categoryName: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  categoryDescription: {
    color: '#D0CDDF',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  questionCount: {
    color: '#FFD75E',
    fontSize: 11,
    fontWeight: '800',
    marginTop: 'auto',
    paddingTop: 10,
  },
  setupLabel: {
    marginTop: 22,
  },
  setupChoices: {
    flexDirection: 'row',
    gap: 8,
  },
  setupChoice: {
    flex: 1,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  modeChoices: {
    gap: 8,
  },
  modeChoice: {
    minHeight: 50,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  setupChoiceText: {
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.45,
  },
  progressMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 34,
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  streakBadge: {
    borderRadius: 99,
    backgroundColor: '#FFE7A3',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  streakBadgeText: {
    color: '#6A3A00',
    fontSize: 12,
    fontWeight: '900',
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    marginBottom: 10,
  },
  backButtonText: {
    color: '#C7C2DF',
    fontSize: 14,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#302D49',
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#FF6B77',
  },
  questionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    marginBottom: 16,
  },
  categoryPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#ECE8FF',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  categoryText: {
    color: '#6554C0',
    fontSize: 12,
    fontWeight: '800',
  },
  questionNumber: {
    color: '#8B879D',
    fontSize: 13,
    marginTop: 16,
  },
  prompt: {
    color: '#24213A',
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '800',
    marginTop: 8,
  },
  answers: {
    gap: 10,
  },
  answerButton: {
    minHeight: 64,
    borderRadius: 16,
    backgroundColor: '#2D2948',
    borderWidth: 2,
    borderColor: '#3D3860',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  answerLetter: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#464160',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  answerLetterText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  answerText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  correctAnswer: {
    backgroundColor: '#24483E',
    borderColor: '#53CDA6',
  },
  wrongAnswer: {
    backgroundColor: '#542F44',
    borderColor: '#FF6B77',
  },
  correctLetter: {
    backgroundColor: '#53CDA6',
  },
  wrongLetter: {
    backgroundColor: '#FF6B77',
  },
  buttonPressed: {
    opacity: 0.75,
  },
  primaryButton: {
    minHeight: 58,
    borderRadius: 16,
    backgroundColor: '#FF6B77',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryButton: {
    padding: 16,
    marginTop: 4,
  },
  secondaryButtonText: {
    color: '#C7C2DF',
    fontSize: 14,
    fontWeight: '700',
  },
  resultCard: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
  },
  resultContent: {
    paddingBottom: 24,
  },
  summaryStats: {
    flexDirection: 'row',
    gap: 12,
    alignSelf: 'stretch',
    marginTop: 22,
  },
  summaryStat: {
    flex: 1,
    minHeight: 90,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 18,
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: '900',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  newRecordBadge: {
    borderRadius: 99,
    backgroundColor: '#FFE7A3',
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginTop: 14,
  },
  newRecordText: {
    color: '#6A3A00',
    fontSize: 13,
    fontWeight: '900',
  },
  highScoresCard: {
    alignSelf: 'stretch',
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.08)',
    padding: 16,
    marginTop: 16,
  },
  highScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(128,128,128,0.25)',
  },
  highScoreRank: {
    width: 18,
    fontSize: 12,
    fontWeight: '800',
  },
  highScoreLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  highScoreValue: {
    color: '#D98717',
    fontSize: 14,
    fontWeight: '900',
  },
  storageError: {
    color: '#C83047',
    fontSize: 12,
    marginTop: 8,
  },
  resultEmoji: {
    fontSize: 72,
  },
  resultTitle: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
    marginTop: 12,
  },
  resultText: {
    color: '#BDB9D1',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(9, 8, 20, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  gameOverCard: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '100%',
    backgroundColor: '#211E3B',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    padding: 16,
    alignItems: 'center',
  },
  gameOverTitle: {
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 1,
  },
  winTitle: { color: '#FFD75E' },
  loseTitle: { color: '#FF7180' },
  gameOverScore: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 2,
  },
  gameOverStats: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 6,
  },
  gameOverStat: {
    width: '31.5%',
    minHeight: 54,
    borderRadius: 12,
    backgroundColor: '#302D49',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  gameOverStatValue: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
  gameOverStatLabel: {
    color: '#C7C2DF',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 1,
  },
  leaderboardCard: {
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.14)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 10,
  },
  leaderboardTitle: {
    color: '#FFD75E',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 3,
  },
  leaderboardEmpty: {
    color: '#C7C2DF',
    fontSize: 11,
    paddingVertical: 8,
  },
  leaderboardRow: {
    minHeight: 25,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.12)',
    gap: 8,
  },
  leaderboardRank: {
    width: 25,
    color: '#D5D1E4',
    fontSize: 12,
    fontWeight: '900',
  },
  rank1: { color: '#FFD75E' },
  rank2: { color: '#D9E1F2' },
  rank3: { color: '#D98758' },
  leaderboardName: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  leaderboardScore: {
    color: '#FFD75E',
    fontSize: 12,
    fontWeight: '900',
  },
  modalActions: {
    width: '100%',
    marginTop: 8,
    gap: 6,
  },
  modalPrimaryButton: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: '#FF6B77',
  },
  modalPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  modalSecondaryButton: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#302D49',
  },
  modalSecondaryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  modalHomeButton: {
    minHeight: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHomeText: {
    color: '#C7C2DF',
    fontSize: 12,
    fontWeight: '700',
  },
});
