export interface User {
  name: string;
  department: string;
  rank: string;
  phone: string;
  photo: string; // base64 or empty for fallback
  status: 'pending' | 'approved' | 'rejected';
  cardNo?: string;
  regDate: string;
  approvedAt?: string;
  isHidden?: boolean;
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  date: string;
  isPinned: boolean;
}

export interface SecurityInfo {
  url: string;
  sharedId: string;
  passwordSecret: string;
}

export function initDB() {
  // Database tables are initialized automatically by the backend server
}

export async function getUsers(): Promise<User[]> {
  try {
    const res = await fetch('/api/users');
    if (!res.ok) throw new Error('Failed to fetch users');
    return await res.json();
  } catch (err) {
    console.error(err);
    return [];
  }
}

export async function findUserByPhone(phone: string): Promise<User | undefined> {
  try {
    const res = await fetch('/api/login/user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });
    if (!res.ok) return undefined;
    const data = await res.json();
    return data.user;
  } catch (err) {
    console.error(err);
    return undefined;
  }
}

export async function registerUser(user: Omit<User, 'status' | 'regDate'>): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch('/api/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    });
    return await res.json();
  } catch (err) {
    console.error(err);
    return { success: false, message: '서버와 통신하는 중 오류가 발생했습니다.' };
  }
}

export async function updateApprovalStatus(phone: string, status: 'approved' | 'rejected' | 'pending'): Promise<boolean> {
  try {
    let endpoint = '';
    if (status === 'approved') endpoint = 'approve';
    else if (status === 'rejected') endpoint = 'reject';
    else endpoint = 'pending';

    const res = await fetch(`/api/users/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({ message: `서버 오류 (${res.status})` }));
      alert(`처리 실패: ${data.message || res.statusText}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error(err);
    alert('서버와 연결할 수 없습니다. 백엔드 서버가 실행 중인지 확인해주세요.');
    return false;
  }
}

export async function hideUser(phone: string): Promise<void> {
  try {
    await fetch('/api/users/hide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });
  } catch (err) {
    console.error(err);
  }
}

export async function unhideUser(phone: string): Promise<void> {
  try {
    await fetch('/api/users/unhide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone })
    });
  } catch (err) {
    console.error(err);
  }
}

export async function getNotices(): Promise<Notice[]> {
  try {
    const res = await fetch('/api/notices');
    if (!res.ok) throw new Error('Failed to fetch notices');
    return await res.json();
  } catch (err) {
    console.error(err);
    return [];
  }
}

export async function addNotice(notice: Omit<Notice, 'id'>): Promise<void> {
  try {
    await fetch('/api/notices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notice)
    });
  } catch (err) {
    console.error(err);
  }
}

export async function updateNotice(id: string, updated: Omit<Notice, 'id'>): Promise<void> {
  try {
    await fetch(`/api/notices/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    });
  } catch (err) {
    console.error(err);
  }
}

export async function deleteNotice(id: string): Promise<void> {
  try {
    await fetch(`/api/notices/${id}`, {
      method: 'DELETE'
    });
  } catch (err) {
    console.error(err);
  }
}

export async function getSecurityInfo(): Promise<SecurityInfo> {
  try {
    const res = await fetch('/api/security');
    if (!res.ok) throw new Error('Failed to fetch security info');
    return await res.json();
  } catch (err) {
    console.error(err);
    return { url: '', sharedId: '', passwordSecret: '' };
  }
}

export async function updateSecurityInfo(info: SecurityInfo): Promise<void> {
  try {
    await fetch('/api/security', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(info)
    });
  } catch (err) {
    console.error(err);
  }
}
