# StudySprint Proposed Data Architecture (Phase 3+)

This document outlines the planned MongoDB/Mongoose entity relationships for StudySprint once academic modules move from local-first Phase 1 previews to database-backed synchronization and collaborative study rooms.

> **Current status (Phase 2):** Only `User` and `sessions` collections are implemented in MongoDB. All entities below are proposed designs for upcoming contributor phases.

## Entity Relationship Diagram

```mermaid
erDiagram
  USER ||--o{ SUBJECT : owns
  USER ||--o{ TASK : creates
  USER ||--o{ EXAMINATION : schedules
  USER ||--o{ NOTE : authors
  USER ||--o{ SYLLABUS_EXTRACTION : requests
  USER ||--o{ STUDY_ROOM : hosts
  USER ||--o{ STUDY_ROOM_MEMBER : joins

  SUBJECT ||--o{ UNIT : contains
  UNIT ||--o{ TOPIC : contains
  SUBJECT ||--o{ TASK : categorizes
  SUBJECT ||--o{ EXAMINATION : assesses
  SUBJECT ||--o{ NOTE : organizes
  SUBJECT ||--o{ SYLLABUS_EXTRACTION : populates

  STUDY_ROOM ||--o{ STUDY_ROOM_MEMBER : has
  STUDY_ROOM ||--o{ SHARED_TASK : tracks
  STUDY_ROOM ||--o{ SHARED_RESOURCE : shares

  USER {
    ObjectId _id PK
    string name
    string email UK
    string passwordHash
    string university
    string course
    string semester
    string avatar
    date createdAt
    date updatedAt
  }

  SUBJECT {
    ObjectId _id PK
    ObjectId ownerId FK
    string code
    string name
    string color
    number credits
    string semester
    boolean archived
  }

  UNIT {
    ObjectId _id PK
    ObjectId subjectId FK
    ObjectId ownerId FK
    string title
    number order
  }

  TOPIC {
    ObjectId _id PK
    ObjectId unitId FK
    ObjectId subjectId FK
    ObjectId ownerId FK
    string title
    string status
    date targetDate
    date completedAt
  }

  SYLLABUS_EXTRACTION {
    ObjectId _id PK
    ObjectId ownerId FK
    ObjectId subjectId FK
    string sourceType
    string status
    object rawPreview
    date createdAt
  }

  TASK {
    ObjectId _id PK
    ObjectId ownerId FK
    ObjectId subjectId FK
    string title
    string priority
    string status
    date dueDate
  }

  EXAMINATION {
    ObjectId _id PK
    ObjectId ownerId FK
    ObjectId subjectId FK
    string title
    date examDate
    string room
    string weight
  }

  NOTE {
    ObjectId _id PK
    ObjectId ownerId FK
    ObjectId subjectId FK
    ObjectId unitId FK
    string title
    string contentMarkdown
    string[] tags
  }

  STUDY_ROOM {
    ObjectId _id PK
    ObjectId hostId FK
    string name
    string inviteCode UK
    string subjectTag
    date createdAt
  }

  STUDY_ROOM_MEMBER {
    ObjectId _id PK
    ObjectId roomId FK
    ObjectId userId FK
    string role
    date joinedAt
  }

  SHARED_TASK {
    ObjectId _id PK
    ObjectId roomId FK
    ObjectId createdBy FK
    string title
    date dueDate
    ObjectId[] completedBy
  }

  SHARED_RESOURCE {
    ObjectId _id PK
    ObjectId roomId FK
    ObjectId uploadedBy FK
    string title
    string url
    string resourceType
  }
```

## Ownership & Isolation Principles

1. **Every personal document** (`Subject`, `Unit`, `Topic`, `Task`, `Examination`, `Note`, `SyllabusExtraction`) carries an indexed `ownerId` referencing `User._id`. All queries MUST scope by `ownerId: req.session.userId`.
2. **Collaborative documents** (`StudyRoomMember`, `SharedTask`, `SharedResource`) MUST authorize requests by verifying membership in `StudyRoomMember` for `{ roomId, userId: req.session.userId }`.
3. **Role boundaries**: `STUDY_ROOM_MEMBER.role` distinguishes `host`, `moderator`, and `member` permissions for deleting rooms or removing members.
4. **Indexes**:
   - `User`: unique index on `email`.
   - `Subject`: compound index on `{ ownerId: 1, code: 1 }`.
   - `Topic`: compound index on `{ ownerId: 1, unitId: 1, status: 1 }`.
   - `StudyRoomMember`: unique compound index on `{ roomId: 1, userId: 1 }`.
   - `Examination`: compound index on `{ ownerId: 1, examDate: 1 }`.
   - `Task`: compound index on `{ ownerId: 1, status: 1, dueDate: 1 }`.
5. **Migration safety**: Local Phase 1 data (`studySprint.v1` and `studyos.data.v1.*`) will only be imported into MongoDB through an explicit user-triggered import flow with validation — never silently merged on login or registration.
