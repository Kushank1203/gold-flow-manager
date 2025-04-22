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
    
    # Check if tables exist before creating them
    cur.execute("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'materials')")
    tables_exist = cur.fetchone()[0]
    
    if not tables_exist:
        # Create tables only if they don't exist
        # Materials table
        cur.execute('''
            CREATE TABLE IF NOT EXISTS materials (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL
            )
        ''')
        
        # Staff table
        cur.execute('''
            CREATE TABLE IF NOT EXISTS staff (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                position VARCHAR(100),
                phone VARCHAR(20),
                join_date DATE DEFAULT CURRENT_DATE
            )
        ''')
        
        # Material issuance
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
        
        # Receive product - Adding product_name
        cur.execute('''
            CREATE TABLE IF NOT EXISTS receive_product (
                id SERIAL PRIMARY KEY,
                material_id INTEGER REFERENCES materials(id),
                staff_id INTEGER REFERENCES staff(id),
                product_name VARCHAR(100),
                weight FLOAT NOT NULL,
                unit VARCHAR(10) NOT NULL,
                receive_date DATE NOT NULL,
                notes TEXT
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
                created_date DATE NOT NULL DEFAULT CURRENT_DATE
            )
        ''')
        
        # Sales table
        cur.execute('''
            CREATE TABLE IF NOT EXISTS sales (
                id SERIAL PRIMARY KEY,
                sale_date DATE NOT NULL,
                customer_id INTEGER REFERENCES customers(id),
                material_id INTEGER REFERENCES materials(id),
                staff_id INTEGER REFERENCES staff(id),
                product_name VARCHAR(100),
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
                transaction_type VARCHAR(20) NOT NULL,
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

# STAFF API
@app.route('/api/staff', methods=['GET'])
def get_staff():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM staff")
    staff = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(staff)

@app.route('/api/staff', methods=['POST'])
def add_staff():
    data = request.json
    name = data.get('name')
    position = data.get('position')
    phone = data.get('phone')
    join_date = data.get('joinDate', datetime.utcnow().date())
    
    if not name:
        return jsonify({'error': 'Staff name required'}), 400
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('''
        INSERT INTO staff (name, position, phone, join_date)
        VALUES (%s, %s, %s, %s) RETURNING *
    ''', (name, position, phone, join_date))
    
    staff = cur.fetchone()
    cur.close()
    conn.close()
    return jsonify(staff), 201

@app.route('/api/staff/<int:staff_id>', methods=['PUT'])
def update_staff(staff_id):
    data = request.json
    name = data.get('name')
    position = data.get('position')
    phone = data.get('phone')
    join_date = data.get('joinDate')
    
    if not name:
        return jsonify({'error': 'Staff name required'}), 400
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('''
        UPDATE staff
        SET name = %s, position = %s, phone = %s, join_date = %s
        WHERE id = %s RETURNING *
    ''', (name, position, phone, join_date, staff_id))
    
    staff = cur.fetchone()
    cur.close()
    conn.close()
    
    if not staff:
        return jsonify({'error': 'Staff not found'}), 404
        
    return jsonify(staff)

@app.route('/api/staff/<int:staff_id>', methods=['DELETE'])
def delete_staff(staff_id):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("DELETE FROM staff WHERE id = %s RETURNING id", (staff_id,))
    result = cur.fetchone()
    cur.close()
    conn.close()
    
    if not result:
        return jsonify({'error': 'Staff not found'}), 404
        
    return jsonify({'message': 'Staff deleted successfully'})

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

    # Create receipt
    cur.execute("INSERT INTO receipts (transaction_type, transaction_id) VALUES ('issue', %s) RETURNING id", (issued['id'],))
    receipt = cur.fetchone()

    cur.close()
    conn.close()
    
    # Add receipt id to the response
    issued['receipt_id'] = receipt['id'] if receipt else None
    return jsonify(issued), 201

@app.route('/api/materials/issue/<int:issue_id>', methods=['DELETE'])
def delete_issue(issue_id):
    conn = get_db_connection()
    cur = conn.cursor()
    # Delete associated receipt first
    cur.execute("DELETE FROM receipts WHERE transaction_type = 'issue' AND transaction_id = %s", (issue_id,))
    # Delete the issuance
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
    product_name = data.get('productName')  # New field
    receive_date = data.get('receiveDate', datetime.utcnow().date())
    notes = data.get('notes')
    
    if not (material_id and staff_id and weight and unit):
        return jsonify({"error": "Missing required fields"}), 400
        
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    cur.execute('''
        INSERT INTO receive_product 
        (material_id, staff_id, product_name, weight, unit, receive_date, notes)
        VALUES (%s, %s, %s, %s, %s, %s, %s) 
        RETURNING *
    ''', (material_id, staff_id, product_name, weight, unit, receive_date, notes))
    
    received = cur.fetchone()
    
    # Create receipt
    cur.execute("INSERT INTO receipts (transaction_type, transaction_id) VALUES ('receive', %s) RETURNING id", (received['id'],))
    receipt = cur.fetchone()
    received['receipt_id'] = receipt['id']
    
    cur.close()
    conn.close()
    return jsonify(received), 201

@app.route('/api/materials/receive/<int:receive_id>', methods=['DELETE'])
def delete_receive(receive_id):
    conn = get_db_connection()
    cur = conn.cursor()
    # Delete associated receipt first
    cur.execute("DELETE FROM receipts WHERE transaction_type = 'receive' AND transaction_id = %s", (receive_id,))
    # Delete the receive record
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

# CUSTOMERS API
@app.route('/api/customers', methods=['GET'])
def get_customers():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('SELECT * FROM customers')
    customers = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(customers)

@app.route('/api/customers', methods=['POST'])
def add_customer():
    data = request.json
    name = data.get('name')
    phone = data.get('phone')
    email = data.get('email')
    address = data.get('address')
    
    if not name:
        return jsonify({'error': 'Customer name is required'}), 400
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('''
        INSERT INTO customers (name, phone, email, address, created_date)
        VALUES (%s, %s, %s, %s, CURRENT_DATE) RETURNING *
    ''', (name, phone, email, address))
    
    customer = cur.fetchone()
    cur.close()
    conn.close()
    return jsonify(customer), 201

@app.route('/api/customers/<int:customer_id>', methods=['PUT'])
def update_customer(customer_id):
    data = request.json
    name = data.get('name')
    phone = data.get('phone')
    email = data.get('email')
    address = data.get('address')
    
    if not name:
        return jsonify({'error': 'Customer name is required'}), 400
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('''
        UPDATE customers
        SET name = %s, phone = %s, email = %s, address = %s
        WHERE id = %s RETURNING *
    ''', (name, phone, email, address, customer_id))
    
    customer = cur.fetchone()
    cur.close()
    conn.close()
    
    if not customer:
        return jsonify({'error': 'Customer not found'}), 404
        
    return jsonify(customer)

@app.route('/api/customers/<int:customer_id>', methods=['DELETE'])
def delete_customer(customer_id):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("DELETE FROM customers WHERE id = %s RETURNING id", (customer_id,))
    result = cur.fetchone()
    cur.close()
    conn.close()
    
    if not result:
        return jsonify({'error': 'Customer not found'}), 404
        
    return jsonify({'message': 'Customer deleted successfully'})

# Add endpoint to fetch products for sales
@app.route('/api/finished-products', methods=['GET'])
def get_finished_products():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    # Fetch all received products with their material names
    cur.execute('''
        SELECT 
            rp.id,
            CASE 
                WHEN rp.product_name IS NOT NULL 
                THEN CONCAT(m.name, ' ', rp.product_name)
                ELSE m.name
            END as name,
            rp.weight,
            rp.unit
        FROM receive_product rp
        JOIN materials m ON rp.material_id = m.id
        ORDER BY rp.receive_date DESC
    ''')
    
    products = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(products)

# Add sales API endpoint
@app.route('/api/sales', methods=['POST'])
def add_sale():
    data = request.json
    customer = data.get('customer')
    product_id = data.get('productId')
    weight = data.get('weight')
    unit = data.get('unit')
    amount = data.get('amount')
    payment_method = data.get('paymentMethod')
    date = data.get('date')
    notes = data.get('notes')
    
    if not (customer and product_id and weight and amount):
        return jsonify({"error": "Missing required fields"}), 400
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    # Check if customer exists or create a new one
    cur.execute("SELECT id FROM customers WHERE name = %s", (customer,))
    customer_record = cur.fetchone()
    
    if customer_record:
        customer_id = customer_record['id']
    else:
        cur.execute("INSERT INTO customers (name, created_date) VALUES (%s, CURRENT_DATE) RETURNING id", (customer,))
        customer_id = cur.fetchone()['id']
    
    # Get product details and material_id
    cur.execute("SELECT * FROM receive_product WHERE id = %s", (product_id,))
    product = cur.fetchone()
    if not product:
        cur.close()
        conn.close()
        return jsonify({"error": f"Product not found (ID {product_id})"}), 404
    
    material_id = product['material_id']
    
    # For staff_id, just use the first staff member (or modify to take staff_id from frontend)
    cur.execute("SELECT id FROM staff ORDER BY id LIMIT 1")
    staff_record = cur.fetchone()
    staff_id = staff_record['id'] if staff_record else 1  # Default to 1 if no staff exists
    
    # Use product_name from receive_product if available, otherwise use null
    product_name = product['product_name']
    
    # Insert the sale
    cur.execute('''
        INSERT INTO sales 
        (sale_date, customer_id, material_id, staff_id, product_name, weight, unit, amount, notes)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        RETURNING *
    ''', (date, customer_id, material_id, staff_id, product_name, weight, unit, amount, notes))
    
    sale = cur.fetchone()
    
    # Create receipt for the sale
    cur.execute("INSERT INTO receipts (transaction_type, transaction_id) VALUES ('sale', %s) RETURNING id", (sale['id'],))
    receipt = cur.fetchone()
    
    cur.close()
    conn.close()
    
    # Add receipt id to the response
    sale['receipt_id'] = receipt['id'] if receipt else None
    
    return jsonify(sale), 201

# Add endpoint to fetch sales history
@app.route('/api/sales/history', methods=['GET'])
def get_sales_history():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    cur.execute('''
        SELECT 
            s.id,
            c.name as customer_name,
            CASE 
                WHEN s.product_name IS NOT NULL 
                THEN s.product_name
                ELSE m.name
            END as product_name,
            s.weight,
            s.unit,
            s.amount,
            s.sale_date,
            s.notes
        FROM sales s
        JOIN customers c ON s.customer_id = c.id
        JOIN materials m ON s.material_id = m.id
        ORDER BY s.sale_date DESC
    ''')
    
    history = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(history)

# Add endpoint to delete sale
@app.route('/api/sales/<int:sale_id>', methods=['DELETE'])
def delete_sale(sale_id):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM sales WHERE id = %s", (sale_id,))
    deleted = cur.rowcount > 0
    cur.close()
    conn.close()
    
    if not deleted:
        return jsonify({"error": "Sale not found"}), 404
    return jsonify({"message": "Sale deleted successfully"})

# healthcheck route
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "message": "API is running"})

if __name__ == '__main__':
    init_db()
    app.run(debug=True)
