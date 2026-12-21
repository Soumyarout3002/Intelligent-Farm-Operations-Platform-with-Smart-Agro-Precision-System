#  FarmVerse
### Intelligent Farm Operations Platform with Smart Agro Precision System

**A centralized platform for managing farm operations, crop activities, resources and agricultural information.**

FarmVerse is a web-based agricultural management platform developed to bring different farming activities together in one place. It helps organize farm information, manage plots, track crop lifecycles, monitor weather and irrigation activities, and maintain other farm-related resources.

---

##  Overview

Managing a farm involves several activities, such as maintaining farm records, monitoring crops, managing irrigation, tracking equipment and organizing agricultural resources.

These activities are often handled separately, making farm management difficult to organize.

FarmVerse aims to simplify this process through a centralized platform where users can manage their farm operations, maintain records and access relevant information through a single application.

##  Key Features

| Module | Description |
|---|---|
| User & Access Management | User accounts, profiles and role-based access. |
| Farm Management | Farm details, plots, soil information and worker management. |
| GIS Farm Mapping | Farm locations, boundaries, plots and area information. |
| Crop Lifecycle | Crop stages, pest and disease records, and harvesting information. |
| Inventory Management | Agricultural stock and inventory management. |
| Weather Monitoring | Weather-related information for farm operations. |
| Irrigation Management | Irrigation schedules and related activities. |
| Equipment Management | Equipment records and maintenance management. |
| Farm Resource Planning | Organization and management of farm resources. |
| Notification Management | Farm-related notifications and alerts. |
| Analytics & Reporting | Farm analytics and downloadable reports. |

*The availability of individual features depends on the current integrated version of the project.*

---

##  Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, JavaScript, HTML5, CSS3 |
| Backend | Java, Spring Boot, Spring MVC |
| Data Access | Spring Data JPA, Hibernate |
| Database | MySQL |
| API | REST APIs |
| Other Backend Tools | Lombok, Maven |
| Development | Git, GitHub, Postman, VS Code, IntelliJ IDEA |

---

##  System Architecture

FarmVerse follows a frontend-backend architecture. The React application communicates with the Spring Boot backend through REST APIs, while MySQL stores application data.

```mermaid
flowchart TB
    U([User])

    subgraph FE["Frontend Layer"]
        R["React Application"]
        UI["Pages and Components"]
        API["API Services"]
    end

    subgraph BE["Backend Layer - Spring Boot"]
        C["REST Controllers"]
        I["Authentication Interceptor"]
        S["Service Layer"]
        D["DTOs"]
        RP["Repository Layer"]
    end

    DB[("MySQL Database")]

    U --> R
    R --> UI
    UI --> API
    API --> C
    C --> I
    I --> S
    S <--> D
    S --> RP
    RP <--> DB

    classDef frontend fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef backend fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef database fill:#fef3c7,stroke:#d97706,color:#78350f

    class R,UI,API frontend
    class C,I,S,D,RP backend
    class DB database
```

### Backend Architecture

The backend follows a layered structure to keep responsibilities separated.

| Layer | Responsibility |
|---|---|
| Controller | Handles HTTP requests and API responses. |
| Service | Contains business logic and application rules. |
| Repository | Performs database operations using Spring Data JPA. |
| Entity | Represents database entities and relationships. |
| DTO | Transfers structured data between application layers and API clients. |
| Interceptor | Handles request authentication and access checks. |

---

##  How a Request Works

For example, when a user requests their farm details:

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant React as React Frontend
    participant Controller as Spring Controller
    participant Auth as Auth Interceptor
    participant Service as Farm Service
    participant Repo as Farm Repository
    participant DB as MySQL

    User->>React: Open farm details
    React->>Controller: GET farm API request
    Controller->>Auth: Validate request authentication
    Auth-->>Controller: Authenticated user
    Controller->>Service: Request farm details
    Service->>Repo: Fetch authorized farm data
    Repo->>DB: Execute database query
    DB-->>Repo: Return farm records
    Repo-->>Service: Return data
    Service-->>Controller: Return response
    Controller-->>React: JSON response
    React-->>User: Display farm details
```

---

##  Module Overview

The platform is organized into modules, each responsible for a particular part of farm operations.

```mermaid
flowchart TD
    A["FarmVerse Platform"]

    A --> B["User & Access Management"]
    A --> C["Farm Operations"]
    A --> D["Crop Management"]
    A --> E["Resource Management"]
    A --> F["Monitoring & Insights"]

    C --> C1["Farm Management"]
    C --> C2["GIS Farm Mapping"]

    D --> D1["Crop Lifecycle"]

    E --> E1["Inventory Management"]
    E --> E2["Equipment Management"]
    E --> E3["Farm Resource Planning"]
    E --> E4["Irrigation Management"]

    F --> F1["Weather Monitoring"]
    F --> F2["Notification Management"]
    F --> F3["Analytics & Reporting"]

    classDef root fill:#14532d,stroke:#166534,color:#ffffff
    classDef module fill:#dcfce7,stroke:#16a34a,color:#14532d
    class A root
    class B,C,D,E,F,C1,C2,D1,E1,E2,E3,E4,F1,F2,F3 module
```

---

##  Project Structure

The repository is organized into separate frontend and backend applications.

```text
FarmVerse/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/backend/
│   │   │   │   ├── config/
│   │   │   │   ├── controller/
│   │   │   │   ├── dto/
│   │   │   │   ├── entity/
│   │   │   │   ├── repository/
│   │   │   │   └── service/
│   │   │   │
│   │   │   └── resources/
│   │   │       └── application.properties
│   │   │
│   │   └── test/
│   └── pom.xml
│
├── README.md
└── LICENSE
```

*This is a representative structure. Adjust the folders to match the actual repository.*

---

##  Getting Started

Follow these instructions to run FarmVerse locally.

### Prerequisites

Install the following tools:

- Java (version required by the backend project)
- Maven
- Node.js and npm
- MySQL
- Git

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd FarmVerse
```

Replace `YOUR_REPOSITORY_URL` with your GitHub repository URL and use the actual cloned folder name.

### 2. Create the Database

Open MySQL and execute:

```sql
CREATE DATABASE farmverse_nexus;
```

### 3. Configure Backend Environment

The current local database configuration uses:

```properties
spring.datasource.url=jdbc:mysql://localhost:3307/farmverse_nexus
spring.datasource.username=root
spring.datasource.password=${DB_PASSWORD}
```

Set your database password as an environment variable.

**Windows PowerShell:**

```powershell
$env:DB_PASSWORD="your_mysql_password"
```

If your MySQL server uses another port, update the datasource URL accordingly.

For Gmail SMTP, configure these environment variables if email functionality is enabled:

```powershell
$env:MAIL_USERNAME="your_email@gmail.com"
$env:MAIL_PASSWORD="your_app_password"
$env:MAIL_ENABLED="true"
$env:FRONTEND_BASE_URL="http://localhost:5173"
```

Do not commit actual passwords or credentials to GitHub.

### 4. Run the Backend

Open a terminal:

```bash
cd backend
mvn spring-boot:run
```

The backend uses port `8080` by default, unless configured otherwise.

### 5. Run the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local development URL displayed by Vite.

---

##  Security

The backend uses a custom request authentication mechanism through a Spring MVC interceptor.

Farm-related operations include ownership checks to ensure users can access only the farm information they are authorized to manage.

Sensitive configuration values, such as database and email credentials, are supplied through environment variables.

---

##  Project Objectives

- Centralize different farm management activities.
- Simplify farm and plot record management.
- Maintain crop lifecycle information.
- Support farm location and boundary management.
- Organize irrigation and agricultural resources.
- Maintain equipment and inventory information.
- Provide useful farm analytics and reports.

---

##  Future Scope

Some possible areas for further development include:

- IoT-based soil and environmental sensor integration.
- Automated irrigation using sensor readings.
- Machine learning-based crop recommendations.
- More detailed crop health monitoring.
- Advanced farm performance analytics.
- Mobile-friendly farm management experience.

---

##  Contributors

<p align="center">
  <b>Meet the FarmVerse Contributors</b>
</p>

<table>
  <tr>
    <td align="center">
      <a href="https://github.com/Soumyarout3002">
        <img src="https://github.com/Soumyarout3002.png" width="75" height="75" alt="USERNAME1"/>
        <br/><sub><b>@Soumyarout3002</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/Mahak-Sahu">
        <img src="https://github.com/Mahak-Sahu.png" width="75" height="75" alt="USERNAME2"/>
        <br/><sub><b>@Mahak-Sahu</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/harshs77">
        <img src="https://github.com/harshs77.png" width="75" height="75" alt="USERNAME3"/>
        <br/><sub><b>@harshs77</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/chandrika-pavuluri">
        <img src="https://github.com/chandrika-pavuluri.png" width="75" height="75" alt="USERNAME4"/>
        <br/><sub><b>@chandrika-pavuluri</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/VarshiniKS-20">
        <img src="https://github.com/VarshiniKS-20.png" width="75" height="75" alt="USERNAME5"/>
        <br/><sub><b>@VarshiniKS-20</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/shravanibhagwat333-beep">
        <img src="https://github.com/shravanibhagwat333-beep.png" width="75" height="75" alt="USERNAME6"/>
        <br/><sub><b>@shravanibhagwat333-beep</b></sub>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/Hrithi28">
        <img src="https://github.com/Hrithi28.png" width="75" height="75" alt="USERNAME7"/>
        <br/><sub><b>@Hrithi28</b></sub>
      </a>
    </td>
  </tr>
</table>

---

##  License

This project is licensed under the **MIT License**.
