import axios from 'axios';

const API_URL = 'http://localhost:4000/api';

async function testTeacherOperations() {
  console.log('🚀 Running Teacher Operations flow verification...');

  const uniqueSuffix = Date.now().toString().slice(-4);
  const tenantSlug = `academy-${uniqueSuffix}`;
  const ownerEmail = `teacher-${uniqueSuffix}@test.com`;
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

    // 2. Login as the Teacher (no headers)
    console.log(`\nStep 2: Logging in as Teacher "${ownerEmail}"...`);
    const teacherLoginRes = await axios.post(`${API_URL}/auth/login`, {
      email: ownerEmail,
      password: password,
    });
    console.log('✅ Teacher Login Success:', teacherLoginRes.data.success);
    const token = teacherLoginRes.data.data.accessToken;

    // 3. Create a course (NO tenant headers, using Bearer Token)
    console.log('\nStep 3: Creating a course (NO x-tenant headers, using Bearer Token)...');
    const courseRes = await axios.post(
      `${API_URL}/courses`,
      {
        title: `Course ${uniqueSuffix}`,
        description: `Detailed description for Course ${uniqueSuffix} with required length.`,
        price: 99900,
        currency: 'inr',
        tags: ['physics', 'math'],
        level: 'beginner',
        language: 'en',
        requirements: ['Basic understanding'],
        whatYouLearn: ['Advanced concepts'],
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    console.log('✅ Course Creation Success:', courseRes.data.success);
    const courseId = courseRes.data.data._id;

    // 4. Invite a teacher (NO tenant headers, using Bearer Token)
    console.log('\nStep 4: Inviting a teacher (NO x-tenant headers, using Bearer Token)...');
    const inviteRes = await axios.post(
      `${API_URL}/teachers/invite`,
      {
        name: `Assistant ${uniqueSuffix}`,
        email: `assistant-${uniqueSuffix}@test.com`,
        password: 'password1234',
        designation: 'Lab Instructor',
        bio: 'Experienced lab assistant',
        phone: '1234567890',
        assignedCourseIds: [courseId],
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    console.log('✅ Teacher Invitation Success:', inviteRes.data.success);

    // 5. Create a batch (NO tenant headers, using Bearer Token)
    console.log('\nStep 5: Creating a batch (NO x-tenant headers, using Bearer Token)...');
    const batchRes = await axios.post(
      `${API_URL}/batches`,
      {
        title: `Batch ${uniqueSuffix}`,
        description: 'Demo batch description',
        price: 199900,
        currency: 'inr',
        tags: ['prep'],
        level: 'intermediate',
        language: 'en',
        whatYouLearn: ['Batch level concepts'],
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    console.log('✅ Batch Creation Success:', batchRes.data.success);

    console.log('\n🎉 ALL TEACHER OPERATIONS COMPLETED SUCCESSFULLY WITH NO TENANT ERRORS!');
  } catch (err: any) {
    console.error('\n❌ Teacher Operation verification failed!');
    if (err.response) {
      console.error('Status:', err.response.status);
      console.error('Response Data:', JSON.stringify(err.response.data, null, 2));
    } else {
      console.error(err.message);
    }
    process.exit(1);
  }
}

testTeacherOperations();
