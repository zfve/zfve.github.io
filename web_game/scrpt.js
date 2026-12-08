// ByteQuest — single-file demo version (no SQL or backend required).
// Demo accounts and progress are stored in this browser only.
// This is for a school prototype, not secure production authentication.

const ACCOUNTS_KEY = 'bytequest-demo-accounts-v1';
const PROGRESS_PREFIX = 'bytequest-demo-progress-v1:';

const bank = {
  1: { difficulty: 'BEGINNER', questions: [
    { text: 'What is a variable used for in programming?', options: ['To store data','To decorate the screen','To turn off the computer','To delete every program'], answer: 0, why: 'A variable is a named storage location that holds a value a program can use.' },
    { text: 'Which C# statement creates an integer named score?', options: ['score int = 5;','int score = 5;','integer = score 5;','make score 5;'], answer: 1, why: 'C# uses the data type first, then the variable name and assigned value.' },
    { text: 'What is points after int points = 10; points = 15;?', options: ['10','5','15','25'], answer: 2, why: 'The second assignment updates points to 15.' }
  ]},
  2: { difficulty: 'BEGINNER', questions: [
    { text: 'Which type stores whole numbers in C#?', options: ['string','int','bool','char'], answer: 1, why: 'int stores whole numbers such as 7, 0, and -12.' },
    { text: 'Which type is suitable for the text "Hello"?', options: ['int','bool','string','double'], answer: 2, why: 'A string stores text and uses double quotes in C#.' },
    { text: 'Which type stores true or false?', options: ['bool','char','string','int'], answer: 0, why: 'A bool can contain either true or false.' }
  ]},
  3: { difficulty: 'INTERMEDIATE', questions: [
    { text: 'What is 8 + 4 * 2?', options: ['24','16','20','14'], answer: 1, why: 'Multiplication comes first: 4 * 2 = 8, then 8 + 8 = 16.' },
    { text: 'What does 9 > 4 evaluate to?', options: ['false','9','true','13'], answer: 2, why: 'The comparison is true because 9 is greater than 4.' },
    { text: 'What is the result of 10 % 3?', options: ['3','1','0','10'], answer: 1, why: 'The % operator returns the remainder. The remainder is 1.' }
  ]},
  4: { difficulty: 'INTERMEDIATE', questions: [
    { text: 'int age = 17; if (age >= 18) print Adult; else print Minor. What prints?', options: ['Adult','Minor','17','Nothing'], answer: 1, why: '17 is less than 18, so the else branch runs.' },
    { text: 'Which keyword provides an alternative if an if condition is false?', options: ['repeat','then','else','next'], answer: 2, why: 'The else block runs when its if condition is false.' },
    { text: 'If score = 90, is score >= 75 true?', options: ['Yes, true','No, false','Only sometimes','It causes an error'], answer: 0, why: '90 is greater than 75, so the condition is true.' }
  ]},
  5: { difficulty: 'ADVANCED', questions: [
    { text: 'How many times does for (int i = 0; i < 3; i++) run?', options: ['2','3','4','Forever'], answer: 1, why: 'It runs for i = 0, 1, and 2, then stops when i becomes 3.' },
    { text: 'What is printed by for (int i = 1; i <= 3; i++) Console.Write(i);?', options: ['012','123','1234','333'], answer: 1, why: 'The loop prints 1, then 2, then 3.' },
    { text: 'What helps a while loop stop when intended?', options: ['Its condition eventually becomes false','It always runs 100 times','It must use a string','It cannot change variables'], answer: 0, why: 'A loop needs a stopping condition or break path when it should finish.' }
  ]},
  6: { difficulty: 'ADVANCED', questions: [
    { text: 'int total=0; for(int i=1;i<=3;i++) total+=i; What is total?', options: ['3','5','6','123'], answer: 2, why: 'The loop adds 1 + 2 + 3, so total becomes 6.' },
    { text: 'What is useful before coding a solution?', options: ['Understand the problem and expected result','Choose random names','Skip testing','Add many loops'], answer: 0, why: 'Knowing the inputs, goal, and expected output helps you design a solution.' },
    { text: 'For numbers 1 through 5, which loop condition fits a counter starting at 1?', options: ['i < 1','i <= 5','i > 5','i == 0'], answer: 1, why: 'i <= 5 includes all values from 1 through 5.' }
  ]}
};

function emptyState() {
  return {
    reviewed: [],
    attempts: 0,
    correct: 0,
    xp: 0,
    unlocked: 1,
    scores: {}
  };
}

let state = emptyState();
let user = null;
let level = 1;
let index = 0;
let chosen = null;
let answered = false;
let score = 0;
let authMode = 'login';

const $ = id => document.getElementById(id);

function showAuthMessage(message, success = false) {
  $('authMessage').textContent = message;
  $('authMessage').classList.toggle('success', success);
}

function setAuthMode(mode) {
  authMode = mode;

  const signup = mode === 'signup';

  $('authTitle').textContent = signup ? 'Create your account' : 'Welcome back!';
  $('authIntro').textContent = signup
    ? 'Join ByteQuest and start your coding adventure.'
    : 'Log in to continue your programming journey.';

  $('authSubmit').textContent = signup ? 'Create Account →' : 'Log In →';
  $('switchText').textContent = signup ? 'Already have an account?' : 'New to ByteQuest?';
  $('switchAuth').textContent = signup ? 'Log in' : 'Create an account';

  $('authName').hidden = !signup;
  $('nameLabel').hidden = !signup;
  $('authName').required = signup;

  $('authPassword').autocomplete = signup ? 'new-password' : 'current-password';

  showAuthMessage('');
}

$('switchAuth').addEventListener('click', () => {
  setAuthMode(authMode === 'login' ? 'signup' : 'login');
});

function progressKey() {
  return PROGRESS_PREFIX + encodeURIComponent((user?.email || 'guest').toLowerCase());
}

function loadProgress() {
  const saved = localStorage.getItem(progressKey());

  state = saved
    ? { ...emptyState(), ...JSON.parse(saved) }
    : emptyState();

  state.reviewed = Array.isArray(state.reviewed) ? state.reviewed : [];
  state.scores = state.scores || {};
}

function save() {
  renderStats();
  localStorage.setItem(progressKey(), JSON.stringify(state));
}

function readAccounts() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '{}');
  } catch {
    return {};
  }
}

function toBase64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

async function hashPassword(password, saltText) {
  if (!window.crypto?.subtle) {
    throw new Error('Password setup requires a secure browser connection. Open the published HTTPS website.');
  }

  const encoder = new TextEncoder();

  const salt = saltText
    ? Uint8Array.from(atob(saltText), c => c.charCodeAt(0))
    : crypto.getRandomValues(new Uint8Array(16));

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 150000,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );

  return {
    salt: toBase64(salt),
    hash: toBase64(bits)
  };
}

function renderStats() {
  $('xp').textContent = state.xp + ' XP';
  $('xpbar').style.width = (state.xp % 100) + '%';

  $('currentLevel').textContent = 'Level ' + state.unlocked;
  $('reviewCount').textContent = state.reviewed.length + ' / 6';
  $('attemptCount').textContent = state.attempts;

  $('lessonProgress').textContent =
    state.reviewed.length + ' of 6 lessons reviewed';

  $('lessonBar').style.width =
    (state.reviewed.length / 6 * 100) + '%';

  $('attempts2').textContent = state.attempts;
  $('correct2').textContent = state.correct;

  $('badge').textContent = state.reviewed.length
    ? '★ First Steps ✓'
    : '★ First Steps 🔒';

  $('achievement').textContent =
    state.reviewed.length || state.attempts
      ? 'Your badges reflect activity saved to your account.'
      : 'Complete a lesson or quiz to earn your first badge.';

  for (let n = 1; n <= 6; n++) {
    const done = state.reviewed.includes(n);

    const status = $('status' + n);

    const button = document.querySelector(
      '.review[data-id="' + n + '"]'
    );

    status.textContent = done ? 'Reviewed ✓' : 'Not reviewed';
    status.classList.toggle('done', done);

    button.textContent = done
      ? 'Reviewed ✓'
      : 'Mark as Reviewed';
  }

  document.querySelectorAll('.level').forEach(button => {
    const number = Number(button.dataset.level);

    button.classList.toggle('selected', number === level);

    button.style.opacity =
      number <= state.unlocked ? '1' : '.58';

    button.querySelector('em').textContent =
      number <= state.unlocked ? '›' : '🔒';
  });
}

function loadQuestion() {
  const question = bank[level].questions[index];

  chosen = null;
  answered = false;

  $('difficulty').textContent =
    'LEVEL ' + level + ' · ' + bank[level].difficulty;

  $('questionNumber').textContent =
    'Question ' + (index + 1) + ' of 3';

  $('question').textContent = question.text;
  $('score').textContent = score;

  $('questionBar').style.width = (index / 3 * 100) + '%';

  $('feedback').hidden = true;
  $('submit').hidden = false;
  $('next').hidden = true;

  $('next').textContent = 'Next Question →';
  $('hint').disabled = false;

  $('next').onclick = handleNext;

  $('answers').innerHTML = question.options.map((option, i) =>
    `<button class="answer" data-a="${i}" type="button">
      <span>${String.fromCharCode(65 + i)}. ${option}</span>
      <span class="answer-mark" aria-hidden="true"></span>
    </button>`
  ).join('');

  document.querySelectorAll('.answer').forEach(button => {
    button.onclick = () => {
      if (answered) return;

      chosen = Number(button.dataset.a);

      document.querySelectorAll('.answer').forEach(answer => {
        answer.classList.toggle('chosen', answer === button);
      });
    };
  });
}

function selectLevel(number) {
  if (number > state.unlocked) {
    alert('Locked level! Pass the previous level with at least 2 correct answers out of 3.');
    return;
  }

  level = number;
  index = 0;
  score = 0;

  renderStats();
  loadQuestion();
}

document.querySelectorAll('.review').forEach(button => {
  button.onclick = () => {
    const number = Number(button.dataset.id);

    if (!state.reviewed.includes(number)) {
      state.reviewed.push(number);
    }

    save();
  };
});

document.querySelectorAll('.level').forEach(button => {
  button.onclick = () => selectLevel(Number(button.dataset.level));
});

$('submit').onclick = () => {
  if (answered) return;

  if (chosen === null) {
    $('feedback').hidden = false;
    $('feedback').textContent = 'Choose an answer first.';
    return;
  }

  answered = true;

  const question = bank[level].questions[index];
  const right = chosen === question.answer;

  if (right) {
    score++;
    state.correct++;
    state.xp += 10;
  }

  $('score').textContent = score;

  document.querySelectorAll('.answer').forEach((button, i) => {
    if (i === question.answer) {
      button.classList.add('correct');
      button.querySelector('.answer-mark').textContent = '✓';
    } else if (i === chosen) {
      button.classList.add('wrong');
      button.querySelector('.answer-mark').textContent = '✕';
    }

    button.disabled = true;
  });

  $('feedback').hidden = false;

  $('feedback').textContent =
    (right ? 'Correct! +10 XP. ' : 'Not quite. ') + question.why;

  $('submit').hidden = true;
  $('next').hidden = false;
  $('hint').disabled = true;

  save();
};

$('hint').onclick = () => {
  $('feedback').hidden = false;

  $('feedback').textContent =
    'Hint: Trace the idea one step at a time. Think about what the concept is designed to do.';
};

function showLevelResults() {
  $('questionNumber').textContent = 'Level Results';
  $('question').textContent = 'Final score: ' + score + ' / 3';

  $('questionBar').style.width = '100%';
  $('answers').innerHTML = '';

  $('feedback').hidden = false;

  $('feedback').textContent = score >= 2
    ? 'Level passed! You can continue to the next unlocked level.'
    : 'Keep practicing. Review the lesson and retry this level.';

  $('submit').hidden = true;
  $('next').hidden = false;

  $('next').textContent =
    score >= 2 && level < 6
      ? 'Continue to Next Level →'
      : 'Retry Level ↻';

  $('next').onclick = () => {
    selectLevel(score >= 2 && level < 6 ? level + 1 : level);
  };
}

function handleNext() {
  if (index < 2) {
    index++;
    loadQuestion();
    return;
  }

  state.attempts++;

  state.scores[level] = Math.max(
    state.scores[level] || 0,
    score
  );

  if (score >= 2 && level === state.unlocked && state.unlocked < 6) {
    state.unlocked++;
  }

  save();
  showLevelResults();
}

$('menuToggle').onclick = () => {
  $('navLinks').classList.toggle('open');
};

document.querySelectorAll('nav a').forEach(link => {
  link.onclick = () => {
    document.querySelectorAll('nav a').forEach(item => {
      item.classList.remove('active');
    });

    link.classList.add('active');
    $('navLinks').classList.remove('open');
  };
});

function enterApp(currentUser) {
  user = currentUser;

  $('currentUserEmail').textContent =
    currentUser.displayName || currentUser.email || 'Student';

  $('authScreen').hidden = true;
  $('app').hidden = false;

  loadProgress();
  renderStats();
  loadQuestion();
}

$('authForm').addEventListener('submit', async event => {
  event.preventDefault();

  const email = $('authEmail').value.trim().toLowerCase();
  const password = $('authPassword').value;

  const accounts = readAccounts();

  $('authSubmit').disabled = true;

  showAuthMessage(
    authMode === 'signup'
      ? 'Creating your demo account…'
      : 'Logging in…'
  );

  try {
    if (authMode === 'signup') {
      const displayName = $('authName').value.trim();

      if (!displayName) {
        throw new Error('Please enter your display name.');
      }

      if (accounts[email]) {
        throw new Error('An account with this email already exists. Please log in.');
      }

      const credentials = await hashPassword(password);

      accounts[email] = {
        displayName,
        ...credentials,
        createdAt: new Date().toISOString()
      };

      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));

      enterApp({ email, displayName });

    } else {
      const account = accounts[email];

      if (!account) {
        throw new Error('No account found with this email. Please create an account first.');
      }

      const credentials = await hashPassword(password, account.salt);

      if (credentials.hash !== account.hash) {
        throw new Error('Incorrect email or password.');
      }

      enterApp({
        email,
        displayName: account.displayName
      });
    }

  } catch (error) {
    showAuthMessage(
      error.message || 'Something went wrong. Please try again.'
    );

  } finally {
    $('authSubmit').disabled = false;
  }
});

$('logoutBtn').onclick = () => {
  user = null;
  state = emptyState();

  $('app').hidden = true;
  $('authScreen').hidden = false;

  $('authForm').reset();

  setAuthMode('login');
};

setAuthMode('login');