# Customer Retention Command Center

> **Causal AI System for Churn Reduction & Uplift Modeling**

This project implements a decision support system that leverages **Causal Inference** and **Uplift Modeling** to identify the root causes of customer churn and optimize retention strategies. Unlike traditional predictive models that only identify *who* is at risk, this system quantifies *why* and determines the optimal intervention for each customer segment.

## Architecture

The system follows a microservices architecture, integrating a React-based command center with a FastAPI backend and a sophisticated causal inference engine.

<p align="center">
  <img src="./assets/Customer_Architechture Diagram.png" alt="Architechture Diagram" width="100%">
</p>

### System Workflow

The architecture facilitates a robust data-to-decision pipeline:

1.  **Interaction**: The **Business Analyst** interacts with the **React Frontend** to visualize churn causal graphs or simulate retention scenarios interactively.
2.  **Request Handling**: The **FastAPI Backend** acts as the high-concurrency gateway, routing validation and inference requests to the appropriate engines.
3.  **Causal Inference**:
    *   **Structure Learning**: The **Causal Discovery** module utilizes the NOTEARS algorithm to learn the causal graph from observational data.
    *   **Uplift Modeling**: The **T-Learner** segments the customer base into actionable groups (e.g., Persuadables vs. Sure Things).
4.  **Counterfactual Engine**: Upon user request, this engine computes "What-If" scenarios (e.g., "Effect of 10% discount on User X") by querying the trained causal models without full retraining.
5.  **Governance**: All incoming data is rigorously validated by **Pandera**, and model artifacts/metrics are automatically versioned in the **MLflow Registry** to ensure reproducibility and auditability.

## Key Capabilities

*   **Causal Discovery**: Utilizes the NOTEARS algorithm to learn Directed Acyclic Graphs (DAGs) from observational data, revealing hidden dependencies between customer attributes.
*   **Targeted Uplift Modeling**: Segments customers using T-Learners into four strategic categories (Persuadables, Sure Things, Lost Causes, Sleeping Dogs) to maximize marketing ROI.
*   **Counterfactual Analysis**: Enables "What-If" simulations to predict the impact of specific interventions (e.g., price changes, support calls) on individual retention probabilities.
*   **Interactive Command Center**: A professional-grade UI built with React 18 and Ant Design, featuring force-directed graphs for causal visualization.

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Ant Design, Recharts, React Force Graph.
- **Backend**: Python 3.9, FastAPI, Pydantic.
- **Causal AI**: CausalNex, Scikit-learn, NetworkX.
- **MLOps**: MLflow (Tracking & Registry), Pandera (Schema Validation), Docker.

## Quick Start

### Prerequisites
- Docker Desktop
- Git

### Installation
1.  **Clone the repository**:
    ```bash
    git clone https://github.com/Logm12/CustomerChurnGraph.git
    cd CustomerChurnGraph
    ```

2.  **Launch Services**:
    ```bash
    docker-compose up --build -d
    ```

3.  **Access Endpoints**:
    - **Command Center**: [http://localhost:3100](http://localhost:3100)
    - **API Documentation**: [http://localhost:8100/docs](http://localhost:8100/docs)
    - **MLflow UI**: [http://localhost:5001](http://localhost:5001)

## Documentation

For a deep dive into the methodology, experimental results, and system design, please refer to the [Project Report](./PROJECT_REPORT.md).

## License

Apache 2.0
