import axios from 'axios';

async function main() {
  try {
    // 1. Login as admin
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'admin@skillswap.dev',
      password: 'Admin1234!',
    });
    console.log('Login status:', loginRes.status);
    const token = loginRes.data.accessToken;

    // 2. Fetch my sessions as teacher
    const sessionsRes = await axios.get('http://localhost:5000/api/sessions/mine?role=teacher', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    console.log('Sessions response envelope:', JSON.stringify(sessionsRes.data, null, 2));

    // 3. Test unpacking like sessionsApi.ts
    const unpacked = sessionsRes.data?.data ?? sessionsRes.data;
    console.log('Unpacked sessions count:', unpacked.sessions?.length);
    console.log('First session:', {
      id: unpacked.sessions?.[0]?.id,
      skill: unpacked.sessions?.[0]?.skill?.name,
      teacher: unpacked.sessions?.[0]?.teacher?.name,
      learner: unpacked.sessions?.[0]?.learner?.name,
      state: unpacked.sessions?.[0]?.state,
      creditAmount: unpacked.sessions?.[0]?.creditAmount,
    });
  } catch (err: any) {
    console.error('Error verifying sessions:', err.response?.data || err.message);
  }
}

main();
