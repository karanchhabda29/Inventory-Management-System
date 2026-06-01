# Inventory Management System

A full-stack Inventory Management System built with FastAPI and React.

## Getting Started

### Prerequisites

- Docker and Docker Compose
- Node.js (for frontend)
- Python 3.10+ (for backend)

### Running with Docker

1. Create a `.env` file in the root directory (or use environment variables) to override defaults:
   ```env
   POSTGRES_USER=admin
   POSTGRES_PASSWORD=your_secure_password
   POSTGRES_DB=inventorydb
   ```
2. Start the database:
   ```bash
   docker-compose up -d
   ```
