
from flask import Flask, request, jsonify
from flask_cors import CORS
import psycopg2
from psycopg2.extras import RealDictCursor
from datetime import datetime
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

DB_CONFIG = {
    "dbname": os.environ.get('DB_NAME', 'gold_factory'),
    "user": os.environ.get('DB_USER', 'postgres'),
    "password": os.environ.get('DB_PASSWORD', 'dumbo@2711vk'),
    "host": os.environ.get('DB_HOST', 'localhost')
}

def get_db_connection():
    conn = psycopg2.connect(**DB_CONFIG)
    conn.autocommit = True
    return conn

# Initialize updated DB schema (only keep minimal required tables)
def init_db():
    conn = get_db_connection()
    cur = conn.cursor()
    # Drop all extra tables to ensure clear schema
    cur.execute("DROP TABLE IF EXISTS gold_balls, designed_balls, raw_material, finished_product, sale, receipts, customer, staff, materials, material_issuance, receive_product CASCADE;")
    # New 'materials' table
    cur.execute('''
        CREATE TABLE IF NOT EXISTS materials (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL
        )
    ''')
    # Customers table
    cur.execute('''
        CREATE TABLE IF NOT EXISTS customers (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            phone VARCHAR(20),
            email VARCHAR(100),
            address TEXT,
            created_date DATE NOT NULL
        )
    ''')
    # Staff table
    cur.execute('''
        CREATE TABLE IF NOT EXISTS staff (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            position VARCHAR(100),
            phone VARCHAR(20),
            join_date DATE
        )
    ''')
    # Material issuance (issue to staff)
    cur.execute('''
        CREATE TABLE IF NOT EXISTS material_issuance (
            id SERIAL PRIMARY KEY,
            material_id INTEGER REFERENCES materials(id),
            staff_id INTEGER REFERENCES staff(id),
            weight FLOAT NOT NULL,
            unit VARCHAR(10) NOT NULL,
            issue_date DATE NOT NULL,
            notes TEXT
        )
    ''')
    # Material receive (from staff)
    cur.execute('''
        CREATE TABLE IF NOT EXISTS receive_product (
            id SERIAL PRIMARY KEY,
            material_id INTEGER REFERENCES materials(id),
            staff_id INTEGER REFERENCES staff(id),
            weight FLOAT NOT NULL,
            unit VARCHAR(10) NOT NULL,
            receive_date DATE NOT NULL,
            notes TEXT
        )
    ''')
    # Sales table (simplified)
    cur.execute('''
        CREATE TABLE IF NOT EXISTS sales (
            id SERIAL PRIMARY KEY,
            sale_date DATE NOT NULL,
            customer_id INTEGER REFERENCES customers(id),
            material_id INTEGER REFERENCES materials(id),
            staff_id INTEGER REFERENCES staff(id),
            weight FLOAT NOT NULL,
            unit VARCHAR(10) NOT NULL,
            amount FLOAT NOT NULL,
            notes TEXT
        )
    ''')
    # Receipts table
    cur.execute('''
        CREATE TABLE IF NOT EXISTS receipts (
            id SERIAL PRIMARY KEY,
            transaction_type VARCHAR(20) NOT NULL, -- 'issue' or 'receive'
            transaction_id INTEGER NOT NULL,
            created_at TIMESTAMP DEFAULT NOW()
        )
    ''')
    cur.close()
    conn.close()

# MATERIALS API
@app.route('/api/materials', methods=['GET'])
def get_materials():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM materials")
    materials = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(materials)

@app.route('/api/materials', methods=['POST'])
def add_material():
    data = request.json
    name = data.get('name')
    if not name:
        return jsonify({'error': 'Material name required'}), 400
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("INSERT INTO materials (name) VALUES (%s) RETURNING *", (name,))
    material = cur.fetchone()
    cur.close()
    conn.close()
    return jsonify(material), 201

# STAFF API (keep as existing, but edit table)
@app.route('/api/staff', methods=['GET'])
def get_staff():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM staff")
    staff = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(staff)

# ISSUING API
@app.route('/api/materials/issue', methods=['POST'])
def issue_material():
    data = request.json
    material_id = data.get('materialId')
    staff_id = data.get('staffId')
    weight = data.get('weight')
    unit = data.get('unit')
    issue_date = data.get('issueDate', datetime.utcnow().date())
    notes = data.get('notes')
    if not (material_id and staff_id and weight and unit):
        return jsonify({"error": "Missing required fields"}), 400
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    # Improve material finding
    cur.execute("SELECT * FROM materials WHERE id = %s", (material_id,))
    material = cur.fetchone()
    if not material:
        cur.close()
        conn.close()
        return jsonify({"error": f"Material not found (ID {material_id})"}), 404
    cur.execute('''INSERT INTO material_issuance (material_id, staff_id, weight, unit, issue_date, notes)
                   VALUES (%s, %s, %s, %s, %s, %s)
                   RETURNING *''',
                 (material_id, staff_id, weight, unit, issue_date, notes))
    issued = cur.fetchone()
    cur.close()
    conn.close()
    return jsonify(issued), 201

@app.route('/api/materials/issue/<int:issue_id>', methods=['DELETE'])
def delete_issue(issue_id):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM material_issuance WHERE id=%s", (issue_id,))
    deleted = cur.rowcount > 0
    cur.close()
    conn.close()
    if not deleted:
        return jsonify({"error": "Issue record not found"}), 404
    return jsonify({"message": "Issue transaction deleted"}), 200

# RECEIVE API
@app.route('/api/materials/receive', methods=['POST'])
def receive_material():
    data = request.json
    material_id = data.get('materialId')
    staff_id = data.get('staffId')
    weight = data.get('weight')
    unit = data.get('unit')
    receive_date = data.get('receiveDate', datetime.utcnow().date())
    notes = data.get('notes')
    if not (material_id and staff_id and weight and unit):
        return jsonify({"error": "Missing required fields"}), 400
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM materials WHERE id = %s", (material_id,))
    material = cur.fetchone()
    if not material:
        cur.close()
        conn.close()
        return jsonify({"error": "Material not found"}), 404
    cur.execute('''INSERT INTO receive_product (material_id, staff_id, weight, unit, receive_date, notes)
                VALUES (%s, %s, %s, %s, %s, %s) RETURNING *''',
                (material_id, staff_id, weight, unit, receive_date, notes))
    received = cur.fetchone()
    cur.close()
    conn.close()
    return jsonify(received), 201

@app.route('/api/materials/receive/<int:receive_id>', methods=['DELETE'])
def delete_receive(receive_id):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM receive_product WHERE id=%s", (receive_id,))
    deleted = cur.rowcount > 0
    cur.close()
    conn.close()
    if not deleted:
        return jsonify({"error": "Receive record not found"}), 404
    return jsonify({"message": "Receive transaction deleted"}), 200

# INVENTORY (list both types of transactions; for history/inventory)
@app.route('/api/inventory', methods=['GET'])
def get_inventory():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('''
        SELECT i.id, 'issue' as action, m.name as material_name, s.name as staff_name, i.weight, i.unit, i.issue_date as date, i.notes
        FROM material_issuance i
        LEFT JOIN materials m ON i.material_id = m.id
        LEFT JOIN staff s ON i.staff_id = s.id
        UNION ALL
        SELECT r.id, 'receive' as action, m.name as material_name, s.name as staff_name, r.weight, r.unit, r.receive_date as date, r.notes
        FROM receive_product r
        LEFT JOIN materials m ON r.material_id = m.id
        LEFT JOIN staff s ON r.staff_id = s.id
        ORDER BY date DESC
    ''')
    inventory = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(inventory)

@app.route('/api/inventory/<action>/<int:txn_id>', methods=['DELETE'])
def delete_inventory(txn_id, action):
    if action == "issue":
        return delete_issue(txn_id)
    elif action == "receive":
        return delete_receive(txn_id)
    else:
        return jsonify({"error": "Invalid action"}), 400

# CUSTOMERS + SALES + RECEIPTS API OMITTED FOR SPACE (keep same as previous, scoped to customers, sales, receipts)
@app.route('/api/customers', methods=['GET'])
def get_customers():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('SELECT * FROM customers')
    customers = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(customers)

# healthcheck route
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "message": "API is running"})

if __name__ == '__main__':
    init_db()
    app.run(debug=True)

