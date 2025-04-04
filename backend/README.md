
# Gold Factory Management System - Backend API

This is the backend API for the Gold Factory Management System, built with Flask and PostgreSQL.

## Setup Instructions

1. **Create a virtual environment**:
   ```
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

2. **Install dependencies**:
   ```
   pip install -r requirements.txt
   ```

3. **Set up PostgreSQL database**:
   - Create a PostgreSQL database named `gold_factory`
   - Update the database connection string in `app.py` if needed

4. **Set environment variables**:
   - DATABASE_URL: Your PostgreSQL connection string (default: postgresql://postgres:postgres@localhost/gold_factory)

5. **Run the application**:
   ```
   python app.py
   ```

## API Endpoints

### Staff Management

- `GET /api/staff` - Get all staff members
- `GET /api/staff/<id>` - Get a specific staff member
- `POST /api/staff` - Add a new staff member
- `PUT /api/staff/<id>` - Update a staff member
- `DELETE /api/staff/<id>` - Delete a staff member
