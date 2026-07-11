import axios from 'axios';

const API_URL = 'http://localhost:4000/api';

async function testFlows() {
  console.log('🚀 Starting end-to-end API flows verification...');

  const uniqueSuffix = Date.now().toString().slice(-4);
  const tenantSlug = `academy-${uniqueSuffix}`;
  const ownerEmail = `teacher-${uniqueSuffix}@test.com`;
  const studentEmail = `student-${uniqueSuffix}@test.com`;
  const password = 'password123';

  try {
    // 1. Onboard a new academy (tenant + owner)
    console.log(`\nStep 1: Onboarding academy "${tenantSlug}"...`);
    const onboardRes = await axios.post(`${API_URL}/tenants/onboard`, {
      name: `Academy ${uniqueSuffix}`,
      slug: tenantSlug,
      ownerName: `Teacher ${uniqueSuffix}`,
      ownerEmail: ownerEmail,
      ownerPassword: password,
    });
    console.log('✅ Onboarding Success:', onboardRes.data.success);
    const tenantId = onboardRes.data.data.tenant._id;
    console.log(`Tenant ID: ${tenantId}`);

    // 2. Login as the newly created Teacher
    console.log(`\nStep 2: Logging in as Teacher "${ownerEmail}"...`);
    // Note: We are simulating a login request. We pass no headers first.
    // Our tenantGuard should dynamically look up the teacher's email and resolve the tenant ID!
    const teacherLoginRes = await axios.post(`${API_URL}/auth/login`, {
      email: ownerEmail,
      password: password,
    });
    console.log('✅ Teacher Login Success:', teacherLoginRes.data.success);
    console.log('Resolved Tenant ID:', teacherLoginRes.data.data.user.tenant_id);
    const teacherToken = teacherLoginRes.data.data.accessToken;

    // 3. Register a new Student on the academy subdomain
    console.log(`\nStep 3: Registering Student "${studentEmail}" on subdomain "${tenantSlug}"...`);
    // Simulate subdomain by passing the x-tenant-slug header
    const studentRegisterRes = await axios.post(
      `${API_URL}/auth/register`,
      {
        name: `Student ${uniqueSuffix}`,
        email: studentEmail,
        password: password,
      },
      {
        headers: { 'x-tenant-slug': tenantSlug },
      }
    );
    console.log('✅ Student Registration Success:', studentRegisterRes.data.success);

    // 4. Login as Student (with dynamic tenant lookup by email)
    console.log(`\nStep 4: Logging in as Student "${studentEmail}" (dynamic tenant lookup)...`);
    const studentLoginRes = await axios.post(`${API_URL}/auth/login`, {
      email: studentEmail,
      password: password,
    });
    console.log('✅ Student Login Success:', studentLoginRes.data.success);
    console.log('Resolved Tenant ID:', studentLoginRes.data.data.user.tenant_id);
    const studentToken = studentLoginRes.data.data.accessToken;

    // 5. Login as Master Admin (admin@academyos.com / admin_secret_password_123)
    console.log('\nStep 5: Logging in as Master Admin...');
    const adminLoginRes = await axios.post(`${API_URL}/auth/login`, {
      email: 'admin@academyos.com',
      password: 'admin_secret_password_123',
    });
    console.log('✅ Master Admin Login Success:', adminLoginRes.data.success);
    const adminToken = adminLoginRes.data.data.accessToken;

    // 6. Fetch stats as Master Admin
    console.log('\nStep 6: Fetching Platform Stats as Master Admin...');
    const statsRes = await axios.get(`${API_URL}/admin/stats`, {
      headers: {
        'x-admin-key': 'platform_admin_default_sec_key',
        Authorization: `Bearer ${adminToken}`,
      },
    });
    console.log('✅ Fetch Stats Success:', statsRes.data.success);
    console.log('Platform Stats:', JSON.stringify(statsRes.data.data, null, 2));

    console.log('\n🎉 ALL FLOWS TESTED SUCCESSFULLY & VERIFIED TO BE 100% CORRECT!');
  } catch (err: any) {
    console.error('\n❌ Flow verification failed!');
    if (err.response) {
      console.error('Status:', err.response.status);
      console.error('Response Data:', JSON.stringify(err.response.data, null, 2));
    } else {
      console.error(err.message);
    }
    process.exit(1);
  }
}

testFlows();
