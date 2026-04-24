import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert
} from 'react-native';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Trash2, Plus, RefreshCw, X, Sparkles, ListPlus, Flame, Trophy, RotateCcw, GripVertical } from 'lucide-react-native';
import ConfettiCannon from 'react-native-confetti-cannon';
import Svg, { Path, G, Text as SvgText, Circle } from 'react-native-svg';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

// Define Option type
type Option = {
  id: string;
  text: string;
};

const STORAGE_KEY = '@picksy_options';
const COLORS = ['#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6', '#f43f5e', '#6366f1', '#14b8a6'];

const createPieSlice = (cx: number, cy: number, radius: number, startAngle: number, endAngle: number) => {
  const x1 = cx + radius * Math.cos(startAngle);
  const y1 = cy + radius * Math.sin(startAngle);
  const x2 = cx + radius * Math.cos(endAngle);
  const y2 = cy + radius * Math.sin(endAngle);

  const largeArcFlag = endAngle - startAngle <= Math.PI ? 0 : 1;

  return [
    "M", cx, cy,
    "L", x1, y1,
    "A", radius, radius, 0, largeArcFlag, 1, x2, y2,
    "Z"
  ].join(" ");
};

const Wheel = ({ options }: { options: Option[] }) => {
  const size = 300;
  const radius = size / 2;
  const cx = radius;
  const cy = radius;
  
  if (options.length === 0) return null;
  if (options.length === 1) {
    return (
       <Svg width={size} height={size}>
         <Circle cx={cx} cy={cy} r={radius} fill={COLORS[0]} />
         <SvgText x={cx} y={cy} fill="white" fontSize="20" fontWeight="bold" textAnchor="middle" alignmentBaseline="middle">
           {options[0].text}
         </SvgText>
       </Svg>
    );
  }

  const sliceAngle = (2 * Math.PI) / options.length;

  return (
    <Svg width={size} height={size}>
      <G>
        {options.map((opt, i) => {
          const startAngle = i * sliceAngle;
          const endAngle = (i + 1) * sliceAngle;
          const d = createPieSlice(cx, cy, radius, startAngle, endAngle);
          
          const midAngle = (startAngle + endAngle) / 2;
          const textX = cx + (radius * 0.6) * Math.cos(midAngle);
          const textY = cy + (radius * 0.6) * Math.sin(midAngle);
          const textRotation = (midAngle * 180) / Math.PI;

          return (
            <G key={opt.id}>
              <Path d={d} fill={COLORS[i % COLORS.length]} stroke="#ffffff" strokeWidth={3} />
              <SvgText
                x={textX}
                y={textY}
                fill="white"
                fontSize="18"
                fontWeight="bold"
                textAnchor="middle"
                alignmentBaseline="middle"
                transform={`rotate(${textRotation}, ${textX}, ${textY})`}
              >
                {opt.text}
              </SvgText>
            </G>
          );
        })}
      </G>
    </Svg>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <MainApp />
    </SafeAreaProvider>
  );
}

function MainApp() {
  const [options, setOptions] = useState<Option[]>([]);
  const [inputText, setInputText] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [isDeciding, setIsDeciding] = useState(false);
  const [spinDegrees, setSpinDegrees] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showStreakInfo, setShowStreakInfo] = useState(false);
  
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const resultScaleAnim = useRef(new Animated.Value(0)).current;
  const spinValue = useRef(new Animated.Value(0)).current;
  
  const insets = useSafeAreaInsets();

  useEffect(() => {
    loadOptions();
    loadStreak();
  }, []);

  const loadStreak = async () => {
    try {
      const storedStreak = await AsyncStorage.getItem('@picksy_streak');
      const lastDate = await AsyncStorage.getItem('@picksy_last_date');
      if (storedStreak) {
        const count = parseInt(storedStreak);
        // Check if streak is still valid
        if (lastDate) {
          const last = new Date(lastDate);
          const now = new Date();
          const diffDays = Math.floor((now.getTime() - last.getTime()) / (1000 * 3600 * 24));
          
          if (diffDays > 1) {
            setStreak(1); // Reset to 1 instead of 0
            await AsyncStorage.setItem('@picksy_streak', '1');
          } else {
            setStreak(count);
          }
        }
      } else {
        // First time user
        setStreak(1);
        await AsyncStorage.setItem('@picksy_streak', '1');
        await AsyncStorage.setItem('@picksy_last_date', new Date().toISOString());
      }
    } catch (e) {
      console.error('Failed to load streak', e);
    }
  };

  const updateStreak = async () => {
    try {
      const now = new Date();
      const lastDateStr = await AsyncStorage.getItem('@picksy_last_date');
      let newStreak = streak;

      if (lastDateStr) {
        const last = new Date(lastDateStr);
        const diffDays = Math.floor((now.getTime() - last.getTime()) / (1000 * 3600 * 24));
        
        if (diffDays === 1) {
          newStreak += 1;
        } else if (diffDays > 1) {
          newStreak = 1;
        }
        // If diffDays === 0, it's the same day, no change to count
      } else {
        newStreak = 1;
      }

      setStreak(newStreak);
      await AsyncStorage.setItem('@picksy_streak', newStreak.toString());
      await AsyncStorage.setItem('@picksy_last_date', now.toISOString());
    } catch (e) {
      console.error('Failed to update streak', e);
    }
  };

  const loadOptions = async () => {
    try {
      const storedOptions = await AsyncStorage.getItem(STORAGE_KEY);
      if (storedOptions) {
        setOptions(JSON.parse(storedOptions));
      }
    } catch (e) {
      console.error('Failed to load options', e);
    }
  };

  const saveOptions = async (newOptions: Option[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newOptions));
    } catch (e) {
      console.error('Failed to save options', e);
    }
  };

  const addOption = () => {
    if (inputText.trim() === '') return;
    
    if (options.find(o => o.text.toLowerCase() === inputText.trim().toLowerCase())) {
       setInputText('');
       return;
    }

    const newOption = { id: Date.now().toString(), text: inputText.trim() };
    const newOptions = [...options, newOption];
    setOptions(newOptions);
    saveOptions(newOptions);
    setInputText('');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const removeOption = (id: string) => {
    const newOptions = options.filter(o => o.id !== id);
    setOptions(newOptions);
    saveOptions(newOptions);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const decide = () => {
    if (options.length === 0) return;
    
    setIsDeciding(true);
    setResult(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      })
    ]).start();

    const winnerIndex = Math.floor(Math.random() * options.length);
    const sliceAngle = 360 / options.length;
    
    // Calculate the target rotation to land the winner slice under the pointer (at top: -90 / 270 deg)
    const centerOfWinner = (winnerIndex + 0.5) * sliceAngle;
    const targetRotation = 270 - centerOfWinner;
    
    const fullSpins = 360 * 6; // 6 full spins
    const currentBase = spinDegrees - (spinDegrees % 360);
    let newRotation = currentBase + fullSpins + targetRotation;
    
    // Ensure we always spin forward at least a few times
    if (newRotation < spinDegrees + 360 * 3) {
      newRotation += 360;
    }

    // Small haptics during spin
    let hapticInterval = setInterval(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, 200);

    resultScaleAnim.setValue(0);
    
    Animated.timing(spinValue, {
      toValue: newRotation,
      duration: 4000,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true
    }).start(() => {
      clearInterval(hapticInterval);
      setSpinDegrees(newRotation);
      setResult(options[winnerIndex].text);
      setIsDeciding(false);
      updateStreak();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      Animated.spring(resultScaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 40,
        useNativeDriver: true,
      }).start();
    });
  };

  const clearAndStartOver = () => {
    Animated.timing(resultScaleAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true
    }).start(() => {
      setResult(null);
      setOptions([]);
      saveOptions([]);
      setSpinDegrees(0);
      spinValue.setValue(0);
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const spinInterpolate = spinValue.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg']
  });

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView 
        style={styles.keyboardView} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
        
        {/* HEADER */}
        <View style={[styles.header, { paddingTop: Math.max(insets.top + 24, 40) }]}>
            <View style={styles.headerTop}>
              <View style={styles.titleRow}>
                <Sparkles color="#ec4899" size={28} style={{ marginRight: 8 }} />
                <Text style={styles.appName}>Picksy</Text>
              </View>
              {streak > 0 && (
                <TouchableOpacity 
                  style={styles.streakBadge}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setShowStreakInfo(true);
                  }}
                >
                  <Flame color="#f59e0b" size={18} fill="#f59e0b" />
                  <Text style={styles.streakText}>{streak}</Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.tagline}>Stop thinking. Start doing.</Text>
          </View>

      {/* MAIN CONTENT AREA */}
      <View style={styles.mainContent}>
        {result || isDeciding ? (
          <View style={styles.wheelContainer}>
            {/* The Pointer */}
            {(!result || isDeciding) && <View style={styles.pointer} />}
            {/* The Wheel */}
            <Animated.View style={{ transform: [{ rotate: spinInterpolate }] }}>
              <Wheel options={options} />
            </Animated.View>

            {result && !isDeciding && (
              <Animated.View style={[styles.resultOverlay, { transform: [{ scale: resultScaleAnim }] }]}>
                <ConfettiCannon 
                  count={250} 
                  origin={{x: 150, y: -50}} 
                  fallSpeed={2500} 
                  fadeOut={true}
                />
                
                <View style={styles.resultCard}>
                  <View style={styles.trophyCircle}>
                    <Trophy color="#f59e0b" size={40} fill="#fef3c7" />
                  </View>
                  
                  <Text style={styles.resultLabel}>Your move is decided!</Text>
                  
                  <View style={styles.resultTextContainer}>
                    <Text 
                      style={styles.resultText} 
                      numberOfLines={3} 
                      adjustsFontSizeToFit
                    >
                      {result}
                    </Text>
                  </View>
                  
                  <Text style={styles.resultSubLabel}>No excuses now 😄</Text>
                  
                  <TouchableOpacity style={styles.startFreshBtn} onPress={clearAndStartOver}>
                    <RotateCcw color="#fff" size={20} />
                    <Text style={styles.startFreshText}>Clear & Start Fresh</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            )}
          </View>
        ) : (
          <View style={styles.optionsContainer}>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Add an option (e.g., Sleep, Study)"
                placeholderTextColor="#94a3b8"
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={addOption}
                returnKeyType="done"
              />
              <TouchableOpacity 
                style={[styles.addButton, inputText.trim() === '' && styles.addButtonDisabled]} 
                onPress={addOption}
                disabled={inputText.trim() === ''}
              >
                <Plus color={inputText.trim() === '' ? '#94a3b8' : '#fff'} size={24} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={options}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              renderItem={({ item, index }) => (
                <View style={styles.optionItem}>
                  <View style={styles.optionLeft}>
                    <GripVertical color="#cbd5e1" size={20} />
                    <View style={[styles.colorDot, { backgroundColor: COLORS[index % COLORS.length] }]} />
                    <Text style={styles.optionText}>{item.text}</Text>
                  </View>
                  <TouchableOpacity onPress={() => removeOption(item.id)} style={styles.removeButton}>
                    <X color="#94a3b8" size={20} />
                  </TouchableOpacity>
                </View>
              )}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <View style={styles.emptyIconCircle}>
                    <ListPlus color="#94a3b8" size={32} />
                  </View>
                  <Text style={styles.emptyText}>No options yet</Text>
                  <Text style={styles.emptySubText}>Add at least two things to choose from.</Text>
                </View>
              }
            />
          </View>
        )}
      </View>

      {/* BOTTOM ACTION */}
      {!result && !isDeciding && (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom + 16, 16) }]}>
          <Animated.View style={{ transform: [{ scale: scaleAnim }], width: '100%' }}>
            <TouchableOpacity 
              style={[
                styles.decideButton, 
                (options.length < 2 || isDeciding) && styles.decideButtonDisabled
              ]} 
              onPress={decide}
              disabled={options.length < 2 || isDeciding}
              activeOpacity={0.8}
            >
              <Text style={styles.decideButtonText}>Decide</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}

      {/* STREAK INFO OVERLAY */}
      {showStreakInfo && (
        <View style={styles.fullOverlay}>
          <TouchableOpacity 
            activeOpacity={1} 
            style={styles.overlayBackground} 
            onPress={() => setShowStreakInfo(false)} 
          />
          <View style={styles.streakCard}>
            <View style={styles.flameCircleLarge}>
              <Flame color="#f59e0b" size={48} fill="#f59e0b" />
            </View>
            
            <Text style={styles.streakCardTitle}>{streak} Day Streak!</Text>
            <Text style={styles.streakCardSub}>
              {streak === 1 
                ? "You've started your journey! Come back tomorrow to keep the flame alive." 
                : `Amazing! You've been decisive for ${streak} days in a row. Don't stop now!`}
            </Text>
            
            <View style={styles.streakStatsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>{streak}</Text>
                <Text style={styles.statLbl}>Current</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={styles.statVal}>Best</Text>
                <Text style={styles.statLbl}>{streak}</Text>
              </View>
            </View>

            <TouchableOpacity 
              style={styles.closeStreakBtn} 
              onPress={() => setShowStreakInfo(false)}
            >
              <Text style={styles.closeStreakText}>Keep it going!</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
        </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff', // Clean white background
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    alignItems: 'center',
    width: '100%',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    position: 'relative',
  },
  streakBadge: {
    position: 'absolute',
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  streakText: {
    marginLeft: 4,
    color: '#92400e',
    fontWeight: '800',
    fontSize: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    color: '#64748b',
    marginTop: 6,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  mainContent: {
    flex: 1,
    paddingHorizontal: 16,
  },
  optionsContainer: {
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    shadowColor: '#94a3b8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  input: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 18,
    fontSize: 16,
    color: '#0f172a',
    fontWeight: '500',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  addButton: {
    backgroundColor: '#3b82f6', 
    borderRadius: 16,
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  addButtonDisabled: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  listContent: {
    paddingBottom: 40,
  },
  optionItem: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginHorizontal: 12,
  },
  optionText: {
    fontSize: 16,
    color: '#1e293b',
    fontWeight: '600',
    flex: 1,
  },
  removeButton: {
    padding: 8,
    marginRight: -8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
  },
  emptyText: {
    fontSize: 18,
    color: '#334155',
    fontWeight: '700',
  },
  emptySubText: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 8,
  },
  footer: {
    padding: 16,
  },
  decideButton: {
    backgroundColor: '#0f172a', 
    borderRadius: 100,
    paddingVertical: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 12,
  },
  decideButtonDisabled: {
    backgroundColor: '#e2e8f0',
    shadowOpacity: 0,
    elevation: 0,
  },
  decideButtonText: {
    fontSize: 20,
    color: '#ffffff',
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  wheelContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointer: {
    width: 0, 
    height: 0, 
    backgroundColor: 'transparent', 
    borderStyle: 'solid', 
    borderLeftWidth: 20, 
    borderRightWidth: 20, 
    borderTopWidth: 30, 
    borderLeftColor: 'transparent', 
    borderRightColor: 'transparent', 
    borderTopColor: '#0f172a', 
    marginBottom: -15, 
    zIndex: 10 
  },
  resultOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    zIndex: 100,
  },
  resultCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 32,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.1,
    shadowRadius: 30,
    elevation: 20,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  trophyCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fffbeb',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#fde68a',
  },
  resultLabel: {
    fontSize: 18,
    color: '#64748b',
    fontWeight: '700',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  resultTextContainer: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    marginBottom: 16,
    width: '100%',
    alignItems: 'center',
  },
  resultText: {
    fontSize: 42,
    fontWeight: '900',
    color: '#0f172a',
    textAlign: 'center',
  },
  resultSubLabel: {
    fontSize: 16,
    color: '#94a3b8',
    fontWeight: '600',
    marginBottom: 40,
  },
  startFreshBtn: {
    backgroundColor: '#0f172a',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 100,
    gap: 12,
    width: '100%',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  startFreshText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  fullOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  overlayBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
  },
  streakCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#ffffff',
    borderRadius: 32,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 25,
  },
  flameCircleLarge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#fff7ed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#fed7aa',
  },
  streakCardTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0f172a',
    marginBottom: 12,
  },
  streakCardSub: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  streakStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 24,
    padding: 20,
    marginBottom: 32,
    width: '100%',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0f172a',
  },
  statLbl: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e2e8f0',
  },
  closeStreakBtn: {
    backgroundColor: '#0f172a',
    paddingVertical: 18,
    paddingHorizontal: 40,
    borderRadius: 100,
    width: '100%',
    alignItems: 'center',
  },
  closeStreakText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
});
