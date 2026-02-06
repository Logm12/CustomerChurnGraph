<<<<<<< HEAD
# Customer Retention Command Center

A professional decision support system that leverages **Causal Inference** and **Uplift Modeling** to reduce customer churn. By identifying *why* customers leave and distinguishing "Persuadables" from "Lost Causes," this tool enables surgical retention strategies with maximized ROI.

---

## Key Features

*   **Causal Discovery:** Automatically learns the structure of cause-and-effect relationships from data using the NOTEARS algorithm.
*   **What-If Simulation:** Interactive dashboard to simulate scenarios (e.g., "What if we increase satisfaction by 10%?") and view predicted uplift.
*   **Segment Analysis:** Automatically classifies customers into strategic groups:
    *   **Persuadables** (Target these)
    *   **Sure Things** (Leave alone)
    *   **Lost Causes** (Do not waste budget)
    *   **Sleeping Dogs** (Avoid treatment)
*   **Premium UI:** Built with a modern "Glassmorphism" design system using React and Ant Design.

---

## Technology Stack

*   **Frontend:** React 18, TypeScript, Vite, Ant Design, Recharts, React Force Graph.
*   **Backend:** Python 3.9, FastAPI, Uvicorn, Pydantic.
*   **Data Science:** CausalNex, Scikit-learn (T-Learners), Pandas, NetworkX.
*   **MLOps:** MLflow (Experiment Tracking), Pandera (Data Validation).
*   **Infrastructure:** Docker, Docker Compose, Nginx.

---

## Installation & Setup

### Prerequisites
*   Docker Desktop (Active and Running)
*   Git

### Quick Start
1.  **Clone the repository**:
    ```bash
    git clone https://github.com/your-org/customer-retention-cc.git
    cd customer-retention-cc
    ```

2.  **Start the System**:
    ```bash
    docker-compose up --build -d
    ```

3.  **Access the Application**:
    *   **Frontend (Command Center):** [http://localhost:3100](http://localhost:3100)
    *   **Backend API Documentation:** [http://localhost:8100/docs](http://localhost:8100/docs)
    *   **MLflow UI:** [http://localhost:5001](http://localhost:5001)

---

## Architecture

The system follows a micro-services architecture for modularity and scalability:

```mermaid
graph TD
    User[Analyst] -->|HTTP| Frontend[React Frontend (Nginx)]
    Frontend -->|REST API| Backend[FastAPI Backend]
    Backend -->|Inference| DSEngine[Causal Inference Engine]
    DSEngine -->|Load Model| MLflow[MLflow Registry]
    DSEngine -->|Validate Data| Pandera[Pandera Validator]
```

---

## Testing

We employ a rigorous testing strategy ensuring system reliability:

*   **Backend Tests:** Run TDD suite for API endpoints.
    ```bash
    docker-compose exec backend pytest
    ```
*   **E2E Verification:** Automated browser verification for UI workflows.

---

## Documentation
For detailed technical information, please refer to the [Project Report](./PROJECT_REPORT.md).

---

**License:** Proprietary - Internal Use Only.
=======
# CustomerChurnGraph
>>>>>>> 988c9b48997118f23a15b44b8f837a034eb049a1
