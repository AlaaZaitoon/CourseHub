const bcrypt = require('bcryptjs');
const pool = require('./pool');

const SEED_USERS = [
  {
    full_name: 'CourseHub Administrator',
    email: 'admin@coursehub.com',
    password: 'Admin@123',
    role: 'ADMIN',
  },
  {
    full_name: 'Dr. Sarah Mitchell',
    email: 'instructor@coursehub.com',
    password: 'Instructor@123',
    role: 'INSTRUCTOR',
  },
  {
    full_name: 'Alex Johnson',
    email: 'student@coursehub.com',
    password: 'Student@123',
    role: 'STUDENT',
  },
];

const SEED_COURSES = [
  {
    title: 'Full-Stack Web Engineering Fundamentals',
    description:
      'Master modern web architecture from HTTP and relational databases to REST API design, JWT authentication, and scalable backend patterns.',
    category: 'Web Development',
    status: 'APPROVED',
    lessons: [
      {
        title: 'Introduction to Programming & Web Architecture',
        video_url: 'https://www.youtube.com/embed/zOjov-2OZ0E',
        pdf_url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        lesson_order: 1,
      },
      {
        title: 'Relational Databases & SQL Fundamentals',
        video_url: 'https://www.youtube.com/embed/HXV3zeQKqGY',
        pdf_url: 'https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf',
        lesson_order: 2,
      },
      {
        title: 'APIs, Python & Backend Problem Solving',
        video_url: 'https://www.youtube.com/embed/rfscVS0vtbw',
        pdf_url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        lesson_order: 3,
      },
    ],
    quiz: {
      title: 'Web Engineering Final Assessment',
      passing_score: 60,
      questions: [
        {
          question_text: 'Which HTTP status code indicates that a new resource has been successfully created?',
          option_a: '200 OK',
          option_b: '201 Created',
          option_c: '400 Bad Request',
          option_d: '404 Not Found',
          correct_option: 'B',
        },
        {
          question_text: 'In a relational database, what constraint enforces uniqueness across a column such as user email?',
          option_a: 'DEFAULT',
          option_b: 'ORDER BY',
          option_c: 'UNIQUE',
          option_d: 'GROUP BY',
          correct_option: 'C',
        },
        {
          question_text: 'Which mechanism is commonly used to transmit stateless user identity in REST API headers?',
          option_a: 'JSON Web Token (JWT) Bearer header',
          option_b: 'CSS stylesheet link',
          option_c: 'HTML meta tag',
          option_d: 'SQL View trigger',
          correct_option: 'A',
        },
        {
          question_text: 'What does ON DELETE CASCADE do on a foreign key relationship?',
          option_a: 'Prevents deleting any parent record',
          option_b: 'Automatically removes dependent child rows when the parent row is deleted',
          option_c: 'Copies rows to a backup table',
          option_d: 'Resets primary key sequences to 1',
          correct_option: 'B',
        },
        {
          question_text: 'Why should passwords be hashed with bcrypt instead of stored as plaintext?',
          option_a: 'To compress database storage size',
          option_b: 'To speed up SQL JOIN operations',
          option_c: 'To allow admins to read user passwords in plain text',
          option_d: 'To protect user credentials with slow, salted one-way cryptographic hashing',
          correct_option: 'D',
        },
      ],
    },
  },
  {
    title: 'Digital Transformation & Cloud Strategy',
    description:
      'Explore cloud infrastructure, enterprise API integration, microservices, and cybersecurity practices driving modern digital transformation.',
    category: 'Digital Transformation',
    status: 'APPROVED',
    lessons: [
      {
        title: 'Cloud Computing & Modern Infrastructure',
        video_url: 'https://www.youtube.com/embed/M988_fsOSWo',
        pdf_url: 'https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf',
        lesson_order: 1,
      },
      {
        title: 'APIs & Microservices in Enterprise Systems',
        video_url: 'https://www.youtube.com/embed/GZvSYJDk-us',
        pdf_url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        lesson_order: 2,
      },
      {
        title: 'Cybersecurity & Data Governance Basics',
        video_url: 'https://www.youtube.com/embed/inWWhr5tnEA',
        pdf_url: 'https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf',
        lesson_order: 3,
      },
    ],
    quiz: {
      title: 'Digital Transformation Mastery Quiz',
      passing_score: 70,
      questions: [
        {
          question_text: 'Which cloud model provides managed runtime platforms so teams deploy code without managing OS servers?',
          option_a: 'Platform as a Service (PaaS)',
          option_b: 'On-Premise Rack Hosting',
          option_c: 'Local USB Storage',
          option_d: 'Manual Tape Backup',
          correct_option: 'A',
        },
        {
          question_text: 'What is the primary goal of separating frontend, backend API, and database into 3 tiers?',
          option_a: 'Increase manual deployment steps',
          option_b: 'Modularity, independent scaling, and clean separation of concerns',
          option_c: 'Eliminate network requests',
          option_d: 'Avoid using relational databases',
          correct_option: 'B',
        },
        {
          question_text: 'Why does Role-Based Access Control (RBAC) improve platform security?',
          option_a: 'It gives every user admin privileges',
          option_b: 'It disables HTTPS encryption',
          option_c: 'It restricts endpoints and actions according to verified user roles',
          option_d: 'It removes the need for login credentials',
          correct_option: 'C',
        },
        {
          question_text: 'What does CORS primarily protect in browser-based web applications?',
          option_a: 'Database disk partitions',
          option_b: 'CPU clock speed',
          option_c: 'Local file compression',
          option_d: 'Cross-origin HTTP access between unauthorized web origins and an API',
          correct_option: 'D',
        },
        {
          question_text: 'Which strategy helps organizations build reliable systems on a $0 infrastructure budget?',
          option_a: 'Reuse-oriented engineering with managed free-tier cloud services and external media embeds',
          option_b: 'Hosting raw 4K video files directly on free-tier web containers',
          option_c: 'Writing custom cryptographic algorithms from scratch',
          option_d: 'Storing all data in browser cookies',
          correct_option: 'A',
        },
      ],
    },
  },
  {
    title: 'AI & Data Analytics for Business Leaders',
    description:
      'Understand data pipelines, exploratory analysis, and applied machine learning concepts to evaluate AI initiatives in digital enterprises.',
    category: 'Data Science',
    status: 'PENDING',
    lessons: [
      {
        title: 'Data Analytics Pipeline Overview',
        video_url: 'https://www.youtube.com/embed/ua-CiDNNj30',
        pdf_url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        lesson_order: 1,
      },
      {
        title: 'Applied Machine Learning Concepts',
        video_url: 'https://www.youtube.com/embed/i_LwzRVP7bg',
        pdf_url: 'https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf',
        lesson_order: 2,
      },
    ],
    quiz: {
      title: 'Data Analytics Readiness Check',
      passing_score: 60,
      questions: [
        {
          question_text: 'Which stage comes first in a typical data analytics workflow?',
          option_a: 'Data collection and cleaning',
          option_b: 'Final UI printing',
          option_c: 'Deleting historical records',
          option_d: 'Disabling database constraints',
          correct_option: 'A',
        },
        {
          question_text: 'What distinguishes supervised machine learning from unsupervised learning?',
          option_a: 'Supervised learning uses labeled training examples',
          option_b: 'Supervised learning requires no data',
          option_c: 'Unsupervised learning only runs on SQL tables',
          option_d: 'There is no difference between them',
          correct_option: 'A',
        },
        {
          question_text: 'Why is data normalization important in relational analytics schemas?',
          option_a: 'It duplicates records across tables intentionally',
          option_b: 'It reduces redundancy and preserves data integrity',
          option_c: 'It removes all foreign keys',
          option_d: 'It converts numeric columns to images',
          correct_option: 'B',
        },
      ],
    },
  },
];

async function seedDatabase() {
  const { rows: countRows } = await pool.query('SELECT COUNT(*)::int AS count FROM users');
  if (countRows[0].count > 0) {
    console.log('[DB Seed] Users already exist; skipping seed.');
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const userIdsByRole = {};
    for (const user of SEED_USERS) {
      const passwordHash = await bcrypt.hash(user.password, 10);
      const { rows } = await client.query(
        `INSERT INTO users (full_name, email, password_hash, role, is_active)
         VALUES ($1, $2, $3, $4, TRUE)
         RETURNING user_id, role`,
        [user.full_name, user.email.toLowerCase(), passwordHash, user.role]
      );
      userIdsByRole[rows[0].role] = rows[0].user_id;
    }

    const instructorId = userIdsByRole.INSTRUCTOR;

    for (const courseData of SEED_COURSES) {
      const { rows: courseRows } = await client.query(
        `INSERT INTO courses (instructor_id, title, description, category, status)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING course_id`,
        [
          instructorId,
          courseData.title,
          courseData.description,
          courseData.category,
          courseData.status,
        ]
      );
      const courseId = courseRows[0].course_id;

      for (const lesson of courseData.lessons) {
        await client.query(
          `INSERT INTO lessons (course_id, title, video_url, pdf_url, lesson_order)
           VALUES ($1, $2, $3, $4, $5)`,
          [courseId, lesson.title, lesson.video_url, lesson.pdf_url, lesson.lesson_order]
        );
      }

      const { rows: quizRows } = await client.query(
        `INSERT INTO quizzes (course_id, title, passing_score)
         VALUES ($1, $2, $3)
         RETURNING quiz_id`,
        [courseId, courseData.quiz.title, courseData.quiz.passing_score]
      );
      const quizId = quizRows[0].quiz_id;

      for (const q of courseData.quiz.questions) {
        await client.query(
          `INSERT INTO questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            quizId,
            q.question_text,
            q.option_a,
            q.option_b,
            q.option_c,
            q.option_d,
            q.correct_option,
          ]
        );
      }
    }

    await client.query('COMMIT');
    console.log('[DB Seed] Seeded 3 demo users and 3 sample courses (2 APPROVED, 1 PENDING).');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  seedDatabase,
};
