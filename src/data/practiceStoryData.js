/**
 * Dr. When and the Time Travelers — Practice Mode
 *
 * PAGE SCRIPTS — edit the `text` and `narration` fields to change what's shown/spoken.
 * Illustrations: public/practice-content/pg1-pg9
 *
 * Interaction model: NO auto-listening. The only interaction is the red hold-to-talk
 * button that connects to a Gemini Live agent for real-time conversation.
 * The agent knows the correct answer for the current page and guides the child.
 */

export const PRACTICE_CHILD = { name: 'Emma', grade: 'Grade 1' };

export const practiceStory = {
  id: 'practice-drwhen-1',
  title: 'Dr. When and the Time Travelers',
  coverEmoji: '🕰️',
  coverColor: '#4ECDC4',
  curriculum: { grade: 'Grade 1', subject: 'Math', topic: 'Telling Time' },
  characterName: 'Dr. When',
  pages: [
    {
      pageNumber: 1,
      illustration: '/practice-content/pg1_202603280449.jpeg',
      illustrationEmoji: '🕰️',
      text: "Here's a quick reminder on how clocks work.",
      narration: "Here's a quick reminder on how clocks work.",
      hasInteraction: false,
      isLastPage: false,
    },
    {
      pageNumber: 2,
      illustration: '/practice-content/pg2_202603280449.jpeg',
      illustrationEmoji: '🕐',
      text: 'Which clock shows the time from 15 minutes ago?',
      narration: 'Which clock shows the time from 15 minutes ago?',
      hasInteraction: true,
      isLastPage: false,
      // Context for the Gemini Live agent — edit correctAnswer to match your illustration
      agentContext: {
        correctAnswer: 'The clock showing 15 minutes earlier than the current time displayed',
        topic: 'telling time, subtracting 15 minutes',
        pageDescription: 'The illustration shows multiple clocks. The child must identify which one shows the time from 15 minutes ago.',
        hints: ['Think about what number the minute hand was pointing to 15 minutes earlier', 'If the minute hand is at 3, 15 minutes ago it was at 12'],
      },
    },
    {
      pageNumber: 3,
      illustration: '/practice-content/pg3_202603280449.jpeg',
      illustrationEmoji: '✅',
      text: "That's correct. Now on to the next.",
      narration: "That's correct. Now on to the next.",
      hasInteraction: false,
      isLastPage: false,
    },
    {
      pageNumber: 4,
      illustration: '/practice-content/pg4_202603280449.jpeg',
      illustrationEmoji: '🕐',
      text: 'Which clock shows the time from 30 minutes ago?',
      narration: 'Which clock shows the time from 30 minutes ago?',
      hasInteraction: true,
      isLastPage: false,
      agentContext: {
        correctAnswer: 'The clock showing 30 minutes earlier than the current time displayed',
        topic: 'telling time, subtracting 30 minutes',
        pageDescription: 'The illustration shows multiple clocks. The child must identify which one shows the time from 30 minutes ago.',
        hints: ['30 minutes is half an hour', 'The minute hand moves halfway around the clock in 30 minutes'],
      },
    },
    {
      pageNumber: 5,
      illustration: '/practice-content/pg5_202603280449.jpeg',
      illustrationEmoji: '✅',
      text: 'Correct, accident avoided.',
      narration: 'Correct, accident avoided.',
      hasInteraction: false,
      isLastPage: false,
    },
    {
      pageNumber: 6,
      illustration: '/practice-content/pg6_202603280449.jpeg',
      illustrationEmoji: '🕐',
      text: 'Which clock shows the time from 45 minutes ago?',
      narration: 'Which clock shows the time from 45 minutes ago?',
      hasInteraction: true,
      isLastPage: false,
      agentContext: {
        correctAnswer: 'The clock showing 45 minutes earlier than the current time displayed',
        topic: 'telling time, subtracting 45 minutes',
        pageDescription: 'The illustration shows multiple clocks. The child must identify which one shows the time from 45 minutes ago.',
        hints: ['45 minutes is three quarters of an hour', '45 minutes back means the minute hand goes back 9 numbers'],
      },
    },
    {
      pageNumber: 7,
      illustration: '/practice-content/pg7_202603280449.jpeg',
      illustrationEmoji: '✅',
      text: 'Correct.',
      narration: 'Correct.',
      hasInteraction: false,
      isLastPage: false,
    },
    {
      pageNumber: 8,
      illustration: '/practice-content/pg8_202603280449.jpeg',
      illustrationEmoji: '🕐',
      text: 'Which clock shows the time from 1 hour and 15 minutes ago?',
      narration: 'Which clock shows the time from 1 hour and 15 minutes ago?',
      hasInteraction: true,
      isLastPage: false,
      agentContext: {
        correctAnswer: 'The clock showing 1 hour and 15 minutes earlier than the current time displayed',
        topic: 'telling time, subtracting 1 hour 15 minutes',
        pageDescription: 'The illustration shows multiple clocks. The child must identify which one shows the time from 1 hour and 15 minutes ago.',
        hints: ['First go back 1 hour — what does the hour hand change to?', 'Then go back 15 more minutes from there'],
      },
    },
    {
      pageNumber: 9,
      illustration: '/practice-content/pg9_202603280449.jpeg',
      illustrationEmoji: '🏆',
      text: 'Mission accomplished, until next time.',
      narration: 'Mission accomplished, until next time.',
      hasInteraction: false,
      isLastPage: true,
      isCelebration: true,
    },
  ],
  danceSong: {
    id: 'dance-drwhen-1',
    title: 'The Time Travel Dance!',
    videoUrl: '/assets/video/dance-demo.mp4',
    audioUrl: '/assets/audio/dance-demo.mp3',
    durationSeconds: 90,
    bpm: 120,
    movements: [
      { text: 'TICK-TOCK YOUR BODY!', startTime: 0, duration: 5, emoji: '🕐' },
      { text: 'SPIN LIKE CLOCK HANDS!', startTime: 5, duration: 5, emoji: '🔄' },
      { text: 'JUMP UP AND DOWN!', startTime: 10, duration: 5, emoji: '⬆️' },
      { text: 'WIGGLE YOUR ARMS!', startTime: 15, duration: 5, emoji: '🙌' },
      { text: 'MARCH IN PLACE!', startTime: 20, duration: 5, emoji: '🦶' },
      { text: 'CLAP YOUR HANDS!', startTime: 25, duration: 5, emoji: '👏' },
      { text: 'TOUCH YOUR TOES!', startTime: 30, duration: 5, emoji: '🦶' },
      { text: 'WAVE TO DR. WHEN!', startTime: 35, duration: 5, emoji: '🕰️' },
      { text: 'STOMP LIKE A DINOSAUR!', startTime: 40, duration: 5, emoji: '🦕' },
      { text: 'SPIN AROUND!', startTime: 45, duration: 5, emoji: '💫' },
      { text: 'JUMP JUMP JUMP!', startTime: 50, duration: 5, emoji: '🌟' },
      { text: 'WIGGLE WIGGLE!', startTime: 55, duration: 5, emoji: '🎉' },
      { text: 'FLAP YOUR WINGS!', startTime: 60, duration: 5, emoji: '🦋' },
      { text: 'REACH FOR THE STARS!', startTime: 65, duration: 5, emoji: '⭐' },
      { text: 'DANCE DANCE DANCE!', startTime: 70, duration: 5, emoji: '💃' },
      { text: 'TAKE A BIG BOW!', startTime: 75, duration: 5, emoji: '🎭' },
      { text: 'YOU DID IT!', startTime: 80, duration: 10, emoji: '🏆' }
    ]
  }
};
