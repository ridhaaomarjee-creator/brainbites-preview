import { useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const categories = [
  { id: 'sports', title: 'Sports', emoji: '🏆', color: '#302348' },
  { id: 'gaming', title: 'Gaming / Fortnite', emoji: '🎮', color: '#263F4B' },
  { id: 'music', title: 'Music', emoji: '🎧', color: '#4A3045' },
  { id: 'movies', title: 'Movies', emoji: '🎬', color: '#30463F' },
  { id: 'general', title: 'General Knowledge', emoji: '💡', color: '#4A3B30' },
  { id: 'random', title: 'Random', emoji: '🎲', color: '#353252' },
];

const sports = [
  { id: 'football', title: 'Football', emoji: '⚽' },
  { id: 'basketball', title: 'Basketball', emoji: '🏀' },
  { id: 'cricket', title: 'Cricket', emoji: '🏏' },
  { id: 'rugby', title: 'Rugby', emoji: '🏉' },
  { id: 'random', title: 'Random Sports', emoji: '🎲' },
];

const difficulties = [
  { id: 'easy', title: 'Easy', detail: '1 point per correct answer', color: '#24483E' },
  { id: 'medium', title: 'Medium', detail: '2 points per correct answer', color: '#382E51' },
  { id: 'hard', title: 'Hard', detail: '3 points per correct answer', color: '#542F44' },
  { id: 'survival', title: 'Survival', detail: '15 sec · first wrong ends game', color: '#60402B' },
];

export default function Lobby({ onStartGame }) {
  const [step, setStep] = useState('category');
  const [category, setCategory] = useState(null);
  const [sport, setSport] = useState(null);

  function chooseCategory(item) {
    setCategory(item);
    if (item.id === 'random') {
      onStartGame({ categoryId: 'random', difficulty: 'mixed', sport: null });
      return;
    }
    if (item.id === 'sports') {
      setStep('sports');
      return;
    }
    setStep('difficulty');
  }

  function chooseSport(item) {
    setSport(item);
    setStep('difficulty');
  }

  function chooseDifficulty(item) {
    onStartGame({
      categoryId: category?.id,
      difficulty: item.id,
      sport: sport?.id ?? null,
    });
  }

  function goBack() {
    if (step === 'difficulty' && category?.id === 'sports') {
      setStep('sports');
      setSport(null);
      return;
    }
    setStep('category');
    setCategory(null);
    setSport(null);
  }

  const heading = step === 'category'
    ? 'Choose a category'
    : step === 'sports' ? 'Choose your sport' : 'Choose difficulty';
  const subtitle = step === 'category'
    ? 'Pick a world to explore'
    : step === 'sports' ? 'Choose a sports trivia pool' : 'Higher difficulty earns more points';

  return (
    <View style={styles.screen}>
      <View style={styles.heading}>
        {step !== 'category' && (
          <TouchableOpacity accessibilityRole="button" onPress={goBack} style={styles.back} activeOpacity={0.7}>
            <Text style={styles.backText}>‹  Back</Text>
          </TouchableOpacity>
        )}
        <Text style={styles.kicker}>BRAINBITES  ·  GAME SETUP</Text>
        <Text style={styles.title}>{heading}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      {step === 'category' && (
        <View style={styles.grid}>
          {categories.map((item) => (
            <TouchableOpacity
              accessibilityRole="button"
              key={item.id}
              onPress={() => chooseCategory(item)}
              activeOpacity={0.78}
              style={[styles.categoryCard, { backgroundColor: item.color }]}
            >
              <Text style={styles.emoji}>{item.emoji}</Text>
              <Text numberOfLines={2} style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardArrow}>CHOOSE  ↗</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {step === 'sports' && (
        <View style={styles.sportsGrid}>
          {sports.map((item) => (
            <TouchableOpacity
              accessibilityRole="button"
              key={item.id}
              onPress={() => chooseSport(item)}
              activeOpacity={0.78}
              style={styles.sportCard}
            >
              <Text style={styles.sportEmoji}>{item.emoji}</Text>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardArrow}>SELECT  ↗</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {step === 'difficulty' && (
        <View style={styles.difficultyGrid}>
          {difficulties.map((item) => (
            <TouchableOpacity
              accessibilityRole="button"
              key={item.id}
              onPress={() => chooseDifficulty(item)}
              activeOpacity={0.78}
              style={[styles.difficultyCard, { backgroundColor: item.color }]}
            >
              <Text style={styles.difficultyTitle}>{item.title}</Text>
              <Text style={styles.difficultyDetail}>{item.detail}</Text>
              <Text style={styles.cardArrow}>START  ↗</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      <Text style={styles.footer}>FAST THINKING. BIG BRAIN ENERGY.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#17152C',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 8,
  },
  heading: {
    marginBottom: 14,
  },
  back: {
    alignSelf: 'flex-start',
    paddingVertical: 5,
    paddingHorizontal: 2,
    marginBottom: 8,
  },
  backText: {
    color: '#C7C2DF',
    fontSize: 14,
    fontWeight: '700',
  },
  kicker: {
    color: '#FFD75E',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: 5,
  },
  subtitle: {
    color: '#AAA6C4',
    fontSize: 13,
    marginTop: 3,
  },
  grid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  categoryCard: {
    width: '48%',
    height: '31.5%',
    minHeight: 82,
    maxHeight: 130,
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  emoji: {
    fontSize: 25,
    marginBottom: 4,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  cardArrow: {
    color: '#FFD75E',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginTop: 8,
  },
  sportsGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sportCard: {
    width: '48%',
    height: '30%',
    minHeight: 82,
    maxHeight: 130,
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: '#2D2948',
    paddingHorizontal: 14,
  },
  sportEmoji: {
    fontSize: 26,
    marginBottom: 6,
  },
  difficultyGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  difficultyCard: {
    width: '48%',
    height: '37%',
    minHeight: 112,
    maxHeight: 164,
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 14,
  },
  difficultyTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
  difficultyDetail: {
    color: '#E0DDEC',
    fontSize: 11,
    lineHeight: 15,
    marginTop: 5,
  },
  footer: {
    color: '#77728F',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    textAlign: 'center',
    paddingVertical: 8,
  },
});
