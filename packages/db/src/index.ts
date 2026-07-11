// ── DB Package Barrel Exports ─────────────────────────────────
export { connectDB, disconnectDB } from './connection';

// Schemas
export { Tenant } from './schemas/Tenant';
export type { TenantDocument } from './schemas/Tenant';

export { User } from './schemas/User';
export type { UserDocument } from './schemas/User';

export { Course } from './schemas/Course';
export type { CourseDocument } from './schemas/Course';

export { Subject } from './schemas/Subject';
export type { SubjectDocument } from './schemas/Subject';

export { Batch } from './schemas/Batch';
export type { BatchDocument, BatchCourseEntry } from './schemas/Batch';

export { Test } from './schemas/Test';
export type { TestDocument, MCQQuestionDoc } from './schemas/Test';

export { TestAttempt } from './schemas/TestAttempt';
export type { TestAttemptDocument, AnswerRecordDoc } from './schemas/TestAttempt';

export { Order } from './schemas/Order';
export type { OrderDocument } from './schemas/Order';

export { Query } from './schemas/Query';
export type { QueryDocument, QueryReplyDoc } from './schemas/Query';

export { LiveLecture } from './schemas/LiveLecture';
export type { LiveLectureDocument } from './schemas/LiveLecture';

export { VideoProgress } from './schemas/VideoProgress';
export type { VideoProgressDocument } from './schemas/VideoProgress';

