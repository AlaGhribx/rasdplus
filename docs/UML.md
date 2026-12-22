# Rasd+ UML models

These diagrams describe the implemented system. GitHub and VS Code (Mermaid extension) display them directly.

## 1. Use cases

```mermaid
flowchart LR
  visitor([Visitor])
  citizen([Citizen])
  agent([Municipal agent])
  admin([Administrator])

  subgraph Rasd+
    browse(Browse the map and statuses)
    account(Create an account)
    report(Report an issue: photo, position, category)
    duplicate(Be warned of a similar report nearby)
    confirm(Confirm an existing report)
    follow(Follow own reports)
    notified(Receive notifications)
    process(Change the status, answer, add a proof photo)
    triage(Set the priority, reroute to another service)
    stats(View and export statistics)
    assign(Choose the responsible agent)
    reopen(Reopen a closed report)
    manage(Manage services and agents)
  end

  visitor --- browse & account
  citizen --- browse & report & confirm & follow & notified
  report -. extend .- duplicate
  agent --- process & triage & stats & notified
  admin --- process & triage & stats & assign & reopen & manage
```

Agents only reach the reports of their own service. Administrators reach all of them.

## 2. Classes

```mermaid
classDiagram
  class User {
    +string name
    +string email
    +string phone
    +UserRole role
    +publicName() string
    +isStaff() bool
  }
  class Service {
    +string name_ar
    +string name_fr
    +string name_en
    +string icon
    +string color
  }
  class Report {
    +string reference_code
    +string title
    +string description
    +string image_path
    +decimal latitude
    +decimal longitude
    +string address
    +ReportStatus status
    +ReportPriority priority
    +int upvotes_count
    +datetime resolved_at
  }
  class ReportLog {
    +ReportStatus old_status
    +ReportStatus new_status
    +string comment
    +string resolution_image_path
  }
  class DuplicateDetector {
    +haversine(lat1, lng1, lat2, lng2) float
    +nearest(candidates, lat, lng, radius) match
    +find(service, lat, lng) match
  }
  class ReportWorkflow {
    +submit(citizen, attributes, photo, duplicateOf) Report
    +changeStatus(report, status, actor, comment, photo)
    +triage(report, changes)
  }
  class ReportStatus {
    <<enumeration>>
    received
    in_progress
    resolved
    rejected
    +transitionsFor(role) ReportStatus[]
  }

  Service "0..1" <-- "0..*" User : works in
  Service "1" <-- "0..*" Report : routed to
  User "0..1" <-- "0..*" Report : author
  User "0..1" <-- "0..*" Report : responsible agent
  User "0..*" -- "0..*" Report : confirms
  Report "0..1" <-- "0..*" Report : duplicate of
  Report "1" *-- "1..*" ReportLog : timeline
  ReportWorkflow ..> Report
  DuplicateDetector ..> Report
  Report --> ReportStatus
```

## 3. Status workflow

```mermaid
stateDiagram-v2
  [*] --> received : citizen submits
  received --> in_progress : agent takes charge
  received --> rejected : comment required
  in_progress --> resolved : proof photo optional
  in_progress --> rejected : comment required
  resolved --> in_progress : administrator reopens
  rejected --> in_progress : administrator reopens
  resolved --> [*]
  rejected --> [*]
```

Each transition writes a `report_logs` row, notifies the author and the citizens who confirmed the report, and also applies to its open duplicates.

## 4. Sequence: from report to resolution

```mermaid
sequenceDiagram
  actor C as Citizen
  participant A as Web or mobile app
  participant API as Laravel API
  participant DB as MySQL
  actor G as Agent of the service

  C->>A: Photo, position, category, description
  A->>API: POST /reports
  API->>DB: Open reports of the service within 40 m
  alt Similar report found
    API-->>A: 409 with the nearby report
    A->>C: Same problem?
    alt Yes
      A->>API: POST /reports/{id}/upvote
    else No
      A->>API: POST /reports with confirm_duplicate=1
      API->>DB: Create, linked by duplicate_of_id
    end
  else None
    API->>DB: Create report and first log
  end
  API->>DB: Notify the agents of the service
  API-->>A: 201 with the reference code
  G->>API: PATCH /reports/{id}/status in_progress
  API->>DB: Log, responsible agent, notifications
  G->>API: PATCH /reports/{id}/status resolved with photo
  API->>DB: Log, resolved_at, duplicates, notifications
  A->>API: GET /notifications (every 20 s)
  API-->>A: New status
  A->>C: Report resolved
```

## 5. Database

```mermaid
erDiagram
  services ||--o{ users : employs
  services ||--o{ reports : receives
  users ||--o{ reports : submits
  users ||--o{ report_upvotes : gives
  reports ||--o{ report_upvotes : gets
  reports ||--|{ report_logs : has
  users ||--o{ report_logs : writes
  reports ||--o{ reports : duplicate_of
  users ||--o{ notifications : receives

  reports {
    bigint id PK
    string reference_code UK
    decimal latitude "10,7"
    decimal longitude "10,7"
    enum status
    enum priority
    bigint service_id FK
    bigint user_id FK
    bigint assigned_agent_id FK
    bigint duplicate_of_id FK
    timestamp resolved_at
  }
```

The index `(service_id, status, latitude)` restricts duplicate detection to a narrow band before the exact Haversine distance is computed.

## 6. Architecture

```mermaid
flowchart LR
  web[Web portal<br/>React, Leaflet] -- JSON, bearer token --> api
  mobile[Mobile app<br/>Flutter] -- JSON, bearer token --> api
  api[REST API<br/>Laravel, Sanctum] --> db[(MySQL)]
  api --> files[(Compressed photos)]
  web & mobile --> osm[OpenStreetMap<br/>tiles, Nominatim addresses]
```
