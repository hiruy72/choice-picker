# Picksy 🎯
> **Stop thinking. Start doing.**

Picksy is a polished, high-performance decision-making app built with React Native and Expo. It turns overthinking into a fast, satisfying, and gamified experience.

![App Icon](./assets/icon.png)

## ✨ Features

- **Interactive Spinning Wheel:** A dynamic, SVG-based pie chart that calculates rotation physics to land perfectly on your randomly selected choice.
- **Daily Streak System:** Gamified decisiveness! Track your daily usage with a persistent streak counter and custom interactive modal.
- **Premium UI/UX:**
  - Immersive **edge-to-edge** design.
  - Modern "Glassmorphism" and high-contrast components.
  - Smooth, physics-based animations and transitions.
- **Tactile Feedback:** Full integration with `expo-haptics` for "clicking" wheel sensations and success notifications.
- **Celebration Engine:** Real-time confetti cannons and victory trophies when a decision is reached.
- **Persistence:** All your options and streaks are saved locally using `AsyncStorage`.

## 🚀 Tech Stack

- **Framework:** [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/)
- **Graphics:** [React Native SVG](https://github.com/software-mansion/react-native-svg) & [D3-Shape](https://github.com/d3/d3-shape)
- **Icons:** [Lucide React Native](https://lucide.dev/)
- **Animation:** React Native Animated API & [Confetti Cannon](https://github.com/snipket/react-native-confetti-cannon)
- **Haptics:** [Expo Haptics](https://docs.expo.dev/versions/latest/sdk/haptics/)
- **Storage:** [@react-native-async-storage/async-storage](https://react-native-async-storage.github.io/async-storage/)

## 🛠️ Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd Picksy
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npx expo start -c
   ```

4. **Run on your device:**
   - Scan the QR code with the **Expo Go** app (Android) or Camera app (iOS).

## 📱 Design Philosophy

Picksy is designed to feel like a high-end product, not just a utility tool. We prioritize:
- **Speed:** Zero-friction input and instant animations.
- **Tactility:** Every interaction provides visual or haptic feedback.
- **Simplicity:** One clear goal—make a choice and move on.

---
Built with ❤️ by Antigravity.
