import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '.env'), override: true });

const app = express();
const PORT = process.env.PORT || 7070;

app.use(cors());
app.use(express.json({ limit: '10mb' })); // Support base64 image upload

// MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'chungbuk-union',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Date formatting helper (YYYY.MM.DD)
const formatDate = (dateVal) => {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const date = String(d.getDate()).padStart(2, '0');
  return `${year}.${month}.${date}`;
};

// Date-Time formatting helper (YYYY.MM.DD HH:MM)
const formatDateTime = (dateVal) => {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const date = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}.${month}.${date} ${hours}:${minutes}`;
};

// Initialize DB and default records
async function initDb() {
  try {
    // 1. admins
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id VARCHAR(50) PRIMARY KEY COMMENT '고유식별자 (UUID)',
        admin_id VARCHAR(50) UNIQUE NOT NULL COMMENT '관리자 로그인 ID',
        password_hash VARCHAR(255) NOT NULL COMMENT 'BCrypt 암호화 비밀번호',
        name VARCHAR(50) NOT NULL COMMENT '관리자 이름',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '생성 일시'
      ) COMMENT '시스템 관리자 테이블'
    `);

    // Insert default admin if not exists
    const [admins] = await pool.query('SELECT * FROM admins WHERE admin_id = ?', ['admin']);
    if (admins.length === 0) {
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash('1234', salt);
      await pool.query(
        'INSERT INTO admins (id, admin_id, password_hash, name) VALUES (?, ?, ?, ?)',
        ['a1a1a1a1-1111-1111-1111-111111111111', 'admin', hash, '최고관리자']
      );
      console.log('Default admin user created.');
    }

    // 2. users
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(50) PRIMARY KEY COMMENT '조합원 고유식별자 (UUID)',
        name VARCHAR(50) NOT NULL COMMENT '성명',
        department VARCHAR(100) NOT NULL COMMENT '소속부서',
        \`rank\` VARCHAR(50) NOT NULL COMMENT '직급',
        phone VARCHAR(20) UNIQUE NOT NULL COMMENT '휴대폰 번호 (로그인 ID)',
        photo_url LONGTEXT COMMENT '증명사진 Base64 데이터',
        status VARCHAR(20) NOT NULL DEFAULT 'pending' COMMENT '승인상태 (pending, approved, rejected)',
        card_no VARCHAR(30) UNIQUE COMMENT '조합원증 발급번호',
        reg_date DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '가입 신청 일시',
        approved_at DATETIME COMMENT '승인 완료 일시'
      ) COMMENT '조합원 테이블'
    `);

    // Check if is_hidden column exists, and add it if it doesn't
    const [userColumns] = await pool.query('SHOW COLUMNS FROM users LIKE "is_hidden"');
    if (userColumns.length === 0) {
      await pool.query("ALTER TABLE users ADD COLUMN is_hidden TINYINT(1) DEFAULT 0 COMMENT '표시안함 여부 (1: 숨김, 0: 노출)'");
      console.log('Added is_hidden column to users table.');
    }

    // Insert default users if table is empty
    const [users] = await pool.query('SELECT * FROM users');
    if (users.length === 0) {
      await pool.query(`
        INSERT INTO users (id, name, department, \`rank\`, phone, photo_url, status, card_no, reg_date)
        VALUES 
        ('11111111-1111-1111-1111-111111111111', '이서연', '복지정책과', '주무관 (6급)', '010-2222-3333', NULL, 'pending', NULL, '2026-06-20 10:00:00'),
        ('22222222-2222-2222-2222-222222222222', '박준호', '세무과', '주무관 (5급)', '010-4444-5555', NULL, 'pending', NULL, '2026-06-21 11:30:00'),
        ('33333333-3333-3333-3333-333333333333', '김민수', '행정지원과', '주무관 (6급)', '010-1234-5678', NULL, 'approved', 'CB-2024-0142', '2024-06-22 09:00:00'),
        ('44444444-4444-4444-4444-444444444444', '정하늘', '환경관리과', '주무관 (7급)', '010-7777-8888', NULL, 'approved', 'CB-2024-0143', '2026-05-15 13:00:00')
      `);
      console.log('Default users inserted.');
    }

    // 3. notices
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notices (
        id VARCHAR(50) PRIMARY KEY COMMENT '공지사항 고유식별자',
        title VARCHAR(255) NOT NULL COMMENT '공지 제목',
        content TEXT NOT NULL COMMENT '공지 내용',
        is_pinned TINYINT(1) NOT NULL DEFAULT 0 COMMENT '상단 고정 여부 (1: 고정, 0: 일반)',
        author_id VARCHAR(50) COMMENT '작성자 관리자 ID',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '등록 일시',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '최종 수정 일시'
      ) COMMENT '공지사항 테이블'
    `);

    // Insert default notices if table is empty
    const [notices] = await pool.query('SELECT * FROM notices');
    if (notices.length === 0) {
      await pool.query(`
        INSERT INTO notices (id, title, content, is_pinned, author_id, created_at)
        VALUES 
        ('f1f1f1f1-1111-1111-1111-111111111111', '2026년 정기 대의원대회 개최 안내', '제28차 정기 대의원대회를 2026년 7월 18일(토) 오후 2시, 충북도청 대회의실에서 개최합니다. 안건은 2026년도 사업계획 및 예산(안) 심의입니다. 각 지부 대의원께서는 반드시 참석해 주시기 바랍니다.', 1, 'a1a1a1a1-1111-1111-1111-111111111111', '2026-06-10 09:00:00'),
        ('f2f2f2f2-2222-2222-2222-222222222222', '신규 제휴업체 안내 (병원·주유소·서점)', '충청북도공무원노동조합 조합원들을 위한 신규 제휴업체 협약이 체결되었습니다. 지정 병원, 주유소, 서점 이용 시 조합원증을 제시하시면 추가 할인 혜택을 받으실 수 있습니다. 자세한 혜택 사항은 노동조합 홈페이지 공지사항 첨부파일을 참조하시기 바랍니다.', 0, 'a1a1a1a1-1111-1111-1111-111111111111', '2026-05-28 10:00:00'),
        ('f3f3f3f3-3333-3333-3333-333333333333', '2026년 상반기 조합비 납부 안내', '2026년도 상반기 조합비 납부 및 정산 일정에 대해 안내드립니다. 조합원 여러분께서는 납부 기한 내에 지침에 따라 처리해 주시기 바랍니다. 관련 문의는 행정지원과 조합비 담당자에게 연락 바랍니다.', 0, 'a1a1a1a1-1111-1111-1111-111111111111', '2026-05-02 14:00:00')
      `);
      console.log('Default notices inserted.');
    }

    // 4. system_settings
    await pool.query(`
      CREATE TABLE IF NOT EXISTS system_settings (
        id INT PRIMARY KEY DEFAULT 1 COMMENT '기본값 1 (단일 레코드)',
        service_url VARCHAR(255) NOT NULL COMMENT '보안 검증 URL',
        shared_id VARCHAR(100) NOT NULL COMMENT '보안 통신 공유 ID',
        password_secret VARCHAR(255) NOT NULL COMMENT '보안 암호화 시크릿 키',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '최종 수정 일시',
        CONSTRAINT chk_id CHECK (id = 1)
      ) COMMENT '시스템 보안 설정 테이블'
    `);

    // Insert default system settings if table is empty
    const [settings] = await pool.query('SELECT * FROM system_settings');
    if (settings.length === 0) {
      await pool.query(`
        INSERT INTO system_settings (id, service_url, shared_id, password_secret)
        VALUES (1, 'union.cbgw.go.kr', 'cbgw-member', 'union_chungbuk_2026!')
      `);
      console.log('Default system settings inserted.');
    }

    console.log('Database tables verified/initialized successfully.');
  } catch (err) {
    console.error('Error initializing database tables:', err);
  }
}

// -------------------------------------------------------------
// API Endpoints
// -------------------------------------------------------------

// Admin login
app.post('/api/login/admin', async (req, res) => {
  const { adminId, adminPw } = req.body;
  if (!adminId || !adminPw) {
    return res.status(400).json({ success: false, message: '아이디와 비밀번호를 입력해 주세요.' });
  }

  try {
    const [rows] = await pool.query('SELECT * FROM admins WHERE admin_id = ?', [adminId]);
    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: '등록되지 않은 관리자 아이디입니다.' });
    }

    const admin = rows[0];
    const match = await bcrypt.compare(adminPw, admin.password_hash);
    if (!match) {
      return res.status(401).json({ success: false, message: '비밀번호가 올바르지 않습니다.' });
    }

    // Update last login
    await pool.query('UPDATE admins SET last_login_at = NOW() WHERE id = ?', [admin.id]);

    res.json({ success: true, name: admin.name });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// User login
app.post('/api/login/user', async (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, message: '휴대폰 번호를 입력해 주세요.' });
  }

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE phone = ?', [phone]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: '가입 신청 내역이 없습니다. 신규 조합원 가입 신청을 진행해 주세요.' });
    }

    const user = rows[0];
    const formattedUser = {
      name: user.name,
      department: user.department,
      rank: user.rank,
      phone: user.phone,
      photo: user.photo_url || '',
      status: user.status,
      cardNo: user.card_no || undefined,
      regDate: formatDate(user.reg_date)
    };

    res.json({ success: true, user: formattedUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// User signup
app.post('/api/signup', async (req, res) => {
  const { name, department, rank, phone, photo } = req.body;
  if (!name || !department || !rank || !phone) {
    return res.status(400).json({ success: false, message: '필수 정보를 모두 입력해 주세요.' });
  }

  try {
    const [existing] = await pool.query('SELECT id FROM users WHERE phone = ?', [phone]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: '이미 등록된 휴대폰 번호입니다.' });
    }

    const id = crypto.randomUUID();
    await pool.query(
      'INSERT INTO users (id, name, department, \`rank\`, phone, photo_url, status, reg_date) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
      [id, name, department, rank, phone, photo || null, 'pending']
    );

    res.json({ success: true, message: '조합원 가입 신청이 완료되었습니다. 관리자 승인을 기다려주세요.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Get all users (Admin)
app.get('/api/users', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users');
    const usersList = rows.map(u => ({
      name: u.name,
      department: u.department,
      rank: u.rank,
      phone: u.phone,
      photo: u.photo_url || '',
      status: u.status,
      cardNo: u.card_no || undefined,
      regDate: formatDateTime(u.reg_date),
      approvedAt: u.approved_at ? formatDateTime(u.approved_at) : undefined,
      isHidden: !!u.is_hidden
    }));
    res.json(usersList);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Approve user
app.post('/api/users/approve', async (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, message: '휴대폰 번호가 필요합니다.' });
  }

  try {
    const [userRows] = await pool.query('SELECT * FROM users WHERE phone = ?', [phone]);
    if (userRows.length === 0) {
      return res.status(404).json({ success: false, message: '사용자를 찾을 수 없습니다.' });
    }

    const user = userRows[0];
    if (user.status === 'approved') {
      return res.json({ success: true, message: '이미 승인 완료된 사용자입니다.' });
    }

    // Generate unique card no: find max sequence for current year, then +1
    const year = new Date().getFullYear();
    const [maxRows] = await pool.query(
      `SELECT MAX(CAST(SUBSTRING_INDEX(card_no, '-', -1) AS UNSIGNED)) as maxNum
       FROM users WHERE card_no LIKE ?`,
      [`CB-${year}-%`]
    );
    const maxNum = maxRows[0].maxNum || 0;
    const cardNo = `CB-${year}-${String(maxNum + 1).padStart(4, '0')}`;

    await pool.query(
      'UPDATE users SET status = "approved", card_no = ?, approved_at = NOW(), is_hidden = 0 WHERE phone = ?',
      [cardNo, phone]
    );

    res.json({ success: true, message: '조합원 가입을 승인했습니다.', cardNo });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Reject user
app.post('/api/users/reject', async (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, message: '휴대폰 번호가 필요합니다.' });
  }

  try {
    await pool.query('UPDATE users SET status = "rejected", card_no = NULL, approved_at = NULL, is_hidden = 0 WHERE phone = ?', [phone]);
    res.json({ success: true, message: '조합원 신청을 반려했습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Put user back to pending (대기)
app.post('/api/users/pending', async (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, message: '휴대폰 번호가 필요합니다.' });
  }

  try {
    await pool.query('UPDATE users SET status = "pending", card_no = NULL, approved_at = NULL, is_hidden = 0 WHERE phone = ?', [phone]);
    res.json({ success: true, message: '조합원 신청을 대기 상태로 변경했습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Hide user (표시안함)
app.post('/api/users/hide', async (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, message: '휴대폰 번호가 필요합니다.' });
  }

  try {
    await pool.query('UPDATE users SET is_hidden = 1 WHERE phone = ?', [phone]);
    res.json({ success: true, message: '조합원을 표시안함 처리했습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Unhide user (다시 표시)
app.post('/api/users/unhide', async (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, message: '휴대폰 번호가 필요합니다.' });
  }

  try {
    await pool.query('UPDATE users SET is_hidden = 0 WHERE phone = ?', [phone]);
    res.json({ success: true, message: '조합원을 다시 노출 상태로 변경했습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Get notices
app.get('/api/notices', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM notices');
    const sortedNotices = rows.map(n => ({
      id: n.id,
      title: n.title,
      content: n.content,
      date: formatDate(n.created_at),
      isPinned: !!n.is_pinned
    }));

    // Sort: pinned first, then date desc, then id desc
    sortedNotices.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
    });

    res.json(sortedNotices);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Add notice
app.post('/api/notices', async (req, res) => {
  const { title, content, isPinned } = req.body;
  if (!title || !content) {
    return res.status(400).json({ success: false, message: '공지 제목과 내용을 입력해 주세요.' });
  }

  try {
    const id = String(Date.now());
    await pool.query(
      'INSERT INTO notices (id, title, content, is_pinned, author_id) VALUES (?, ?, ?, ?, ?)',
      [id, title, content, isPinned ? 1 : 0, 'a1a1a1a1-1111-1111-1111-111111111111']
    );
    res.json({ success: true, message: '공지사항이 등록되었습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Update notice
app.put('/api/notices/:id', async (req, res) => {
  const { id } = req.params;
  const { title, content, isPinned } = req.body;
  if (!title || !content) {
    return res.status(400).json({ success: false, message: '공지 제목과 내용을 입력해 주세요.' });
  }

  try {
    await pool.query(
      'UPDATE notices SET title = ?, content = ?, is_pinned = ? WHERE id = ?',
      [title, content, isPinned ? 1 : 0, id]
    );
    res.json({ success: true, message: '공지사항이 수정되었습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Delete notice
app.delete('/api/notices/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM notices WHERE id = ?', [id]);
    res.json({ success: true, message: '공지사항이 삭제되었습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Get security settings
app.get('/api/security', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM system_settings WHERE id = 1');
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: '보안 설정을 찾을 수 없습니다.' });
    }
    const s = rows[0];
    res.json({
      url: s.service_url,
      sharedId: s.shared_id,
      passwordSecret: s.password_secret
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Update security settings
app.put('/api/security', async (req, res) => {
  const { url, sharedId, passwordSecret } = req.body;
  if (!url || !sharedId || !passwordSecret) {
    return res.status(400).json({ success: false, message: '모든 보안 설정 값을 입력해 주세요.' });
  }

  try {
    await pool.query(
      'UPDATE system_settings SET service_url = ?, shared_id = ?, password_secret = ? WHERE id = 1',
      [url, sharedId, passwordSecret]
    );
    res.json({ success: true, message: '보안 설정이 변경되었습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: '서버 오류가 발생했습니다.' });
  }
});

// Start server
app.listen(PORT, async () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  await initDb();
});
