import { connectDB, disconnectDB, Tenant, User, Course, Subject, Batch, Order } from '@menticx/db';
import { UserRole, SubscriptionPlan, OrderStatus } from '@menticx/shared';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';

// Load env variables
dotenv.config({ path: path.join(__dirname, '../../.env'), override: true });
dotenv.config({ path: path.join(__dirname, '../../../../.env'), override: true });

async function seedDemo() {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      console.error('❌ MONGODB_URI not found in env');
      process.exit(1);
    }

    console.log('Connecting to MongoDB...');
    await connectDB(mongoUri);

    console.log('Clearing existing demo data if any...');
    // Delete existing demo tenant and its associated documents
    const existingTenant = await Tenant.findOne({ slug: 'demo' });
    if (existingTenant) {
      console.log(`Found existing demo tenant with ID ${existingTenant._id}. Deleting associated records...`);
      await User.deleteMany({ tenant_id: existingTenant._id });
      await Course.deleteMany({ tenant_id: existingTenant._id });
      await Subject.deleteMany({ tenant_id: existingTenant._id });
      await Batch.deleteMany({ tenant_id: existingTenant._id });
      await Tenant.deleteOne({ _id: existingTenant._id });
    }

    // Pre-generate IDs to resolve cross-dependency validation
    const { Types } = await import('mongoose');
    const tenantId = new Types.ObjectId();
    const ownerId = new Types.ObjectId();

    // 1. Create Tenant
    console.log('Creating demo tenant...');
    const tenant = await Tenant.create({
      _id: tenantId,
      ownerId: ownerId,
      slug: 'demo',
      name: 'Menticx Academy',
      branding: {
        primaryColor: '#6366f1',
        secondaryColor: '#8b5cf6',
        accentColor: '#06b6d4',
        logoUrl: '',
        faviconUrl: '',
        bannerUrl: '',
        tagline: 'Menticx Railway Foundation Academy',
        footerText: `© ${new Date().getFullYear()} Menticx Academy. All rights reserved.`
      },
      subscriptionPlan: SubscriptionPlan.STARTER,
      isActive: true,
      maxCourses: 20,
      maxStudents: 1000,
      storageQuotaBytes: 100 * 1024 * 1024 * 1024 // 100 GB
    });
    console.log(`✅ Tenant created: ${tenant.name} (${tenant._id})`);

    // 2. Create Owner User
    console.log('Creating owner user...');
    const hashedPassword = await bcrypt.hash('password123', 10);
    const owner = await User.create({
      _id: ownerId,
      tenant_id: tenantId,
      name: 'Menticx Owner',
      email: 'owner@demo.com',
      passwordHash: hashedPassword,
      role: UserRole.ACADEMY_OWNER,
      isEmailVerified: true,
      isActive: true
    });
    console.log(`✅ Owner created: ${owner.email} (${owner._id})`);

    // Create Platform Admin if not present
    console.log('Checking platform admin...');
    const existingAdmin = await User.findOne({ email: 'admin@menticx.com' });
    if (!existingAdmin) {
      await User.create({
        tenant_id: '000000000000000000000000' as any,
        name: 'Platform Admin',
        email: 'admin@menticx.com',
        passwordHash: hashedPassword,
        role: UserRole.PLATFORM_ADMIN,
        isEmailVerified: true,
        isActive: true
      });
      console.log('✅ Platform Admin seeded: admin@menticx.com');
    }

    // 3. Create Teachers
    console.log('Creating subject expert teachers...');
    const teacherAptitude = await User.create({
      tenant_id: tenantId,
      name: 'Rajesh Kumar',
      email: 'rajesh@demo.com',
      passwordHash: hashedPassword,
      role: UserRole.TEACHER,
      designation: 'General Aptitude Expert',
      bio: 'Ex-Bank PO trainer with 10+ years of teaching quantitative aptitude.',
      phone: '9876500001',
      isEmailVerified: true,
      isActive: true
    });

    const teacherMath = await User.create({
      tenant_id: tenantId,
      name: 'Amit Sharma',
      email: 'amit@demo.com',
      passwordHash: hashedPassword,
      role: UserRole.TEACHER,
      designation: 'Math Scholar',
      bio: 'Specialist in Advanced Mathematics and Arithmetic shortcuts for competitive exams.',
      phone: '9876500002',
      isEmailVerified: true,
      isActive: true
    });

    const teacherScience = await User.create({
      tenant_id: tenantId,
      name: 'Professor H.C. Verma',
      email: 'hcverma@demo.com',
      passwordHash: hashedPassword,
      role: UserRole.TEACHER,
      designation: 'Senior General Science Expert',
      bio: 'Renowned author and physics wizard. Inspiring millions of science students globally.',
      phone: '9876500003',
      isEmailVerified: true,
      isActive: true
    });

    const teacherReasoning = await User.create({
      tenant_id: tenantId,
      name: 'Sonal Mehta',
      email: 'sonal@demo.com',
      passwordHash: hashedPassword,
      role: UserRole.TEACHER,
      designation: 'Logical Reasoning Specialist',
      bio: 'Expert in analytical reasoning, verbal/non-verbal reasoning and pattern tracking.',
      phone: '9876500004',
      isEmailVerified: true,
      isActive: true
    });

    console.log('✅ Faculty teachers created successfully');

    // 4. Create Courses (Subjects)
    console.log('Creating Railway subjects as courses...');
    const courseAptitude = await Course.create({
      tenant_id: tenantId,
      title: 'General Aptitude Foundation',
      description: 'Master quantitative aptitude, calculations, and shortcut tricks for Railway exams.',
      price: 49900,
      currency: 'inr',
      tags: ['aptitude', 'railway'],
      level: 'beginner',
      language: 'hi',
      requirements: ['Basic arithmetic calculation skills'],
      whatYouLearn: ['Percentage rules', 'Ratio & Proportion', 'Time and Work shortcuts'],
      teacherId: teacherAptitude._id,
      createdBy: owner._id,
      isPublished: true,
      enrollmentCount: 120,
    });

    const courseMath = await Course.create({
      tenant_id: tenantId,
      title: 'Math Foundation',
      description: 'Algebra, Geometry, Trigonometry, and Arithmetic fully covered subject-wise.',
      price: 49900,
      currency: 'inr',
      tags: ['math', 'arithmetic', 'railway'],
      level: 'beginner',
      language: 'hi',
      requirements: ['Class 10 level basic math formulas'],
      whatYouLearn: ['Quadratic equations', 'Heights & Distances', 'Number System rules'],
      teacherId: teacherMath._id,
      createdBy: owner._id,
      isPublished: true,
      enrollmentCount: 95,
    });

    const courseScience = await Course.create({
      tenant_id: tenantId,
      title: 'General Science',
      description: 'Physics, Chemistry, and Biology essentials matching the Railway syllabus.',
      price: 49900,
      currency: 'inr',
      tags: ['science', 'physics', 'railway'],
      level: 'beginner',
      language: 'hi',
      requirements: ['Basic interest in elementary science concepts'],
      whatYouLearn: ['Newton laws & motion equations', 'Chemical compounds', 'Human cell biology'],
      teacherId: teacherScience._id,
      createdBy: owner._id,
      isPublished: true,
      enrollmentCount: 150,
    });

    const courseReasoning = await Course.create({
      tenant_id: tenantId,
      title: 'Reasoning Masterclass',
      description: 'Logical reasoning, seating arrangements, coding-decoding, and verbal logic.',
      price: 49900,
      currency: 'inr',
      tags: ['reasoning', 'logic', 'railway'],
      level: 'beginner',
      language: 'hi',
      requirements: ['Basic puzzles solving capacity'],
      whatYouLearn: ['Syllogism', 'Blood relations charts', 'Clock and Calendar tricks'],
      teacherId: teacherReasoning._id,
      createdBy: owner._id,
      isPublished: true,
      enrollmentCount: 88,
    });

    console.log('✅ Subject courses created successfully');

    // Add subjects inside each course so chapters populate
    const subjectAptitude = await Subject.create({
      tenant_id: tenantId,
      courseId: courseAptitude._id,
      title: 'Chapter 1 — Percentages & Fraction Conversions',
      description: 'Fraction values and standard speed calculations.',
      order: 0,
      isPublished: true,
      isFree: true,
      videoStatus: 'ready',
      duration: 1800
    });
    courseAptitude.subjectIds = [subjectAptitude._id];
    await courseAptitude.save();

    const subjectMath = await Subject.create({
      tenant_id: tenantId,
      courseId: courseMath._id,
      title: 'Chapter 1 — Simplification & Bodmas Rule',
      description: 'Fast Bodmas calculations with shortcuts.',
      order: 0,
      isPublished: true,
      isFree: true,
      videoStatus: 'ready',
      duration: 1800
    });
    courseMath.subjectIds = [subjectMath._id];
    await courseMath.save();

    const subjectScience = await Subject.create({
      tenant_id: tenantId,
      courseId: courseScience._id,
      title: 'Chapter 1 — Units, Dimensions & Motion',
      description: 'Overview of units, scalars, vectors and motion equations.',
      order: 0,
      isPublished: true,
      isFree: true,
      videoStatus: 'ready',
      duration: 1800
    });
    courseScience.subjectIds = [subjectScience._id];
    await courseScience.save();

    const subjectReasoning = await Subject.create({
      tenant_id: tenantId,
      courseId: courseReasoning._id,
      title: 'Chapter 1 — Coding-Decoding Rules',
      description: 'Letter-to-letter coding rules.',
      order: 0,
      isPublished: true,
      isFree: true,
      videoStatus: 'ready',
      duration: 1800
    });
    courseReasoning.subjectIds = [subjectReasoning._id];
    await courseReasoning.save();

    // 5. Create "Railway Foundation Batch"
    console.log('Creating Railway Foundation Batch bundle...');
    const now = new Date();
    const discountStart = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 1 day ago
    const discountEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days from now

    const railwayBatch = await Batch.create({
      tenant_id: tenantId,
      title: 'Railway Foundation Batch',
      description: 'Crack your upcoming Railway exams! Includes General Aptitude, Math, General Science, Reasoning etc. taught by expert faculties.',
      price: 149900, // Regular price ₹1,499 (149900 paise)
      discountPrice: 99900, // Discount price ₹999 (99900 paise)
      discountStartDate: discountStart,
      discountEndDate: discountEnd,
      currency: 'inr',
      courses: [
        { courseId: courseAptitude._id, addedAt: new Date() },
        { courseId: courseMath._id, addedAt: new Date() },
        { courseId: courseScience._id, addedAt: new Date() },
        { courseId: courseReasoning._id, addedAt: new Date() },
      ],
      tags: ['rrb', 'railway', 'alp', 'ntpc', 'group-d'],
      level: 'beginner',
      language: 'hi',
      whatYouLearn: [
        'Complete Railway Syllabus (Arithmetic, General Science, Aptitude, Reasoning)',
        'Doubt clearing sessions with dedicated subject experts',
        'Time management tricks and shortcut solutions for speed'
      ],
      createdBy: owner._id,
      isPublished: true,
      enrollmentCount: 250,
    });
    console.log(`✅ Batch created: ${railwayBatch.title} (${railwayBatch._id})`);

    // 6. Create Student User
    console.log('Creating student user...');
    const student = await User.create({
      tenant_id: tenantId,
      name: 'Railway Student',
      email: 'student@demo.com',
      passwordHash: hashedPassword,
      role: UserRole.STUDENT,
      isEmailVerified: true,
      isActive: true
    });
    console.log(`✅ Student created: ${student.email} (${student._id})`);

    // 7. Create Completed Orders for the Student (so they appear in the Students dashboard tab)
    console.log('Creating completed orders for student...');
    
    // Enroll the student in courses manually
    const courseIds = [courseAptitude._id, courseMath._id, courseScience._id, courseReasoning._id];
    student.enrolledCourseIds = courseIds as any;
    await student.save();

    await Order.create({
      tenant_id: tenantId,
      studentId: student._id,
      batchId: railwayBatch._id,
      amount: 99900,
      currency: 'inr',
      platformFee: 9990,
      teacherEarnings: 89910,
      stripePaymentIntentId: `pay_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      status: OrderStatus.COMPLETED,
    });
    console.log(`✅ Completed order for ${railwayBatch.title} created`);

    console.log('--------------------------------------------------');
    console.log('🎉 DEMO ACADEMY SEEDED SUCCESSFULLY!');
    console.log(`🌐 Subdomain: demo.localhost:3000`);
    console.log('--------------------------------------------------');
    console.log(`📧 Owner:    owner@demo.com`);
    console.log(`📧 Teacher:  hcverma@demo.com`);
    console.log(`📧 Student:  student@demo.com`);
    console.log(`🔑 Password: password123`);
    console.log('--------------------------------------------------');

    await disconnectDB();
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

seedDemo();
