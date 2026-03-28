export const curriculumTopics = [
  {
    id: 'g1-math-time',
    grade: 'Grade 1',
    subject: 'Math',
    topic: 'Telling Time',
    questions: [
      {
        id: 'time-1',
        questionText: 'What time does this clock show? The big hand is on 12 and the little hand is on 3.',
        correctAnswer: '3 o\'clock',
        supportedInteractions: ['voice', 'multipleChoice'],
        voiceAcceptableAnswers: ['3 o\'clock', 'three o\'clock', 'three', '3'],
        multipleChoiceOptions: ['3 o\'clock', '6 o\'clock', '12 o\'clock'],
        illustrationPrompt: 'A friendly cartoon clock face showing 3:00 with the hour hand on 3 and minute hand on 12, in a cozy castle tower',
        difficulty: 1,
        hint: 'Look at where the little hand is pointing!'
      },
      {
        id: 'time-2',
        questionText: 'The knight needs to leave at 7 o\'clock. Can you set the clock? What number should the little hand point to?',
        correctAnswer: '7',
        supportedInteractions: ['voice', 'multipleChoice'],
        voiceAcceptableAnswers: ['7', 'seven'],
        multipleChoiceOptions: ['5', '7', '9'],
        illustrationPrompt: 'A knight looking at a large clock on a castle wall, wondering what time to set, colorful storybook style',
        difficulty: 1,
        hint: 'The little hand shows the hour. What number is 7?'
      },
      {
        id: 'time-3',
        questionText: 'When the big hand is on 6, it\'s "thirty" or "half past." What time is it when the little hand is on 5 and the big hand is on 6?',
        correctAnswer: '5:30',
        supportedInteractions: ['voice', 'multipleChoice'],
        voiceAcceptableAnswers: ['5:30', 'five thirty', 'half past five', 'half past 5', '5 30'],
        multipleChoiceOptions: ['5:30', '6:30', '5:00'],
        illustrationPrompt: 'A magical clock showing 5:30 with sparkles around it, inside a fairy tale castle, whimsical storybook illustration',
        difficulty: 2,
        hint: 'The little hand tells the hour, the big hand on 6 means thirty!'
      },
      {
        id: 'time-4',
        questionText: 'The dragon said he\'ll be back in one hour. It\'s 2 o\'clock now. What time will the dragon return?',
        correctAnswer: '3 o\'clock',
        supportedInteractions: ['voice', 'multipleChoice'],
        voiceAcceptableAnswers: ['3 o\'clock', 'three o\'clock', 'three', '3', 'at 3'],
        multipleChoiceOptions: ['3 o\'clock', '4 o\'clock', '1 o\'clock'],
        illustrationPrompt: 'A friendly purple dragon waving goodbye near a clock showing 2:00, promising to return, storybook style',
        difficulty: 2,
        hint: 'One hour after 2 means adding 1 more hour!'
      },
      {
        id: 'time-5',
        questionText: 'School starts at 8 o\'clock and Emma wakes up at 7 o\'clock. How many hours does she have to get ready?',
        correctAnswer: '1 hour',
        supportedInteractions: ['voice', 'multipleChoice'],
        voiceAcceptableAnswers: ['1 hour', 'one hour', '1', 'one'],
        multipleChoiceOptions: ['1 hour', '2 hours', '3 hours'],
        illustrationPrompt: 'A little girl stretching and yawning by a window with a clock showing 7:00, morning sunshine, warm illustration',
        difficulty: 2,
        hint: 'Count from 7 to 8 — how many hours is that?'
      }
    ]
  },
  {
    id: 'g1-ela-phonics',
    grade: 'Grade 1',
    subject: 'Reading',
    topic: 'Letter Sounds',
    questions: [
      {
        id: 'phonics-1',
        questionText: 'What sound does the letter B make? Like in "bear" and "ball"!',
        correctAnswer: 'buh',
        supportedInteractions: ['voice'],
        voiceAcceptableAnswers: ['buh', 'b', 'bah', 'beh'],
        illustrationPrompt: 'A friendly bear holding a ball, with a large letter B, colorful children\'s book style',
        difficulty: 1,
        hint: 'Think about the word "bear" — what sound does it start with?'
      },
      {
        id: 'phonics-2',
        questionText: 'Which word starts with the letter S? Snake, Dog, or Cat?',
        correctAnswer: 'Snake',
        supportedInteractions: ['voice', 'multipleChoice'],
        voiceAcceptableAnswers: ['snake', 'sss', 's'],
        multipleChoiceOptions: ['Snake', 'Dog', 'Cat'],
        illustrationPrompt: 'Three animals - a snake, dog, and cat - standing in a row with a large letter S glowing, playful illustration',
        difficulty: 1,
        hint: 'Ssssnake — do you hear the S sound?'
      }
    ]
  },
  {
    id: 'g1-math-counting',
    grade: 'Grade 1',
    subject: 'Math',
    topic: 'Counting',
    questions: [
      {
        id: 'count-1',
        questionText: 'How many stars can you count?',
        correctAnswer: '5',
        supportedInteractions: ['voice', 'multipleChoice', 'tap'],
        voiceAcceptableAnswers: ['5', 'five'],
        multipleChoiceOptions: ['4', '5', '6'],
        illustrationPrompt: 'Five bright twinkling stars scattered across a dark blue sky, each star clearly distinct, children\'s book illustration',
        difficulty: 1,
        hint: 'Point to each star and count them one by one!'
      }
    ]
  },
  {
    id: 'g1-math-shapes',
    grade: 'Grade 1',
    subject: 'Math',
    topic: 'Shapes & Colors',
    questions: [
      {
        id: 'shapes-1',
        questionText: 'What shape has 3 sides?',
        correctAnswer: 'Triangle',
        supportedInteractions: ['voice', 'multipleChoice'],
        voiceAcceptableAnswers: ['triangle', 'a triangle'],
        multipleChoiceOptions: ['Circle', 'Triangle', 'Square'],
        illustrationPrompt: 'Three shapes - circle, triangle, square - floating in a magical garden, each shape a different bright color',
        difficulty: 1,
        hint: 'Count the sides: 1, 2, 3! What shape is that?'
      }
    ]
  }
];

export const grades = ['Grade 1', 'Grade 2', 'Grade 3'];
export const subjects = {
  'Grade 1': ['Math', 'Reading', 'Science'],
  'Grade 2': ['Math', 'Reading', 'Science'],
  'Grade 3': ['Math', 'Reading', 'Science']
};
export const topics = {
  'Math': ['Telling Time', 'Counting', 'Shapes & Colors', 'Addition'],
  'Reading': ['Letter Sounds', 'Sight Words', 'Words of the Day'],
  'Science': ['Animals', 'Plants', 'Weather']
};
