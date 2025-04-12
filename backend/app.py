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

# Database configuration using dictionary format
DB_CONFIG = {
    "dbname": os.environ.get('DB_NAME', 'gold_factory'),
    "user": os.environ.get('DB_USER', 'postgres'),
    "password": os.environ.get('DB_PASSWORD', 'dumbo@2711vk'),
    "host": os.environ.get('DB_HOST', 'localhost')
}

# Database connection function
def get_db_connection():
    conn = psycopg2.connect(**DB_CONFIG)
    conn.autocommit = True
    return conn

# Initialize database tables
def init_db():
    conn = get_db_connection()
    cur = conn.cursor()
    
    # Create tables if they don't exist
    cur.execute('''
    CREATE TABLE IF NOT EXISTS staff (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        position VARCHAR(100) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        join_date DATE NOT NULL
    )
    ''')
    
    cur.execute('''
    CREATE TABLE IF NOT EXISTS raw_material (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        weight FLOAT NOT NULL,
        unit VARCHAR(10) NOT NULL,
        received_date DATE NOT NULL
    )
    ''')
    
    cur.execute('''
    CREATE TABLE IF NOT EXISTS gold_balls (
        id SERIAL PRIMARY KEY,
        raw_material_id INTEGER REFERENCES raw_material(id),
        name VARCHAR(100) NOT NULL,
        quantity INTEGER NOT NULL,
        weight FLOAT NOT NULL,
        unit VARCHAR(10) NOT NULL,
        produced_date DATE NOT NULL,
        staff_id INTEGER REFERENCES staff(id),
        notes TEXT,
        is_issued BOOLEAN DEFAULT FALSE
    )
    ''')
    
    cur.execute('''
    CREATE TABLE IF NOT EXISTS designed_balls (
        id SERIAL PRIMARY KEY,
        gold_balls_id INTEGER REFERENCES gold_balls(id),
        design_type VARCHAR(100) NOT NULL,
        quantity INTEGER NOT NULL,
        weight FLOAT NOT NULL,
        unit VARCHAR(10) NOT NULL,
        produced_date DATE NOT NULL,
        staff_id INTEGER REFERENCES staff(id),
        notes TEXT
    )
    ''')
    
    cur.execute('''
    CREATE TABLE IF NOT EXISTS finished_product (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        weight FLOAT NOT NULL,
        unit VARCHAR(10) NOT NULL,
        received_date DATE NOT NULL,
        staff_id INTEGER REFERENCES staff(id),
        product_type VARCHAR(50) NOT NULL DEFAULT 'general',
        source_id INTEGER,
        source_type VARCHAR(50)
    )
    ''')
    
    cur.execute('''
    CREATE TABLE IF NOT EXISTS sale (
        id SERIAL PRIMARY KEY,
        date DATE NOT NULL,
        customer VARCHAR(100) NOT NULL,
        product_id INTEGER REFERENCES finished_product(id),
        amount FLOAT NOT NULL,
        weight FLOAT NOT NULL,
        payment_method VARCHAR(50) NOT NULL,
        notes TEXT
    )
    ''')
    
    cur.execute('''
    CREATE TABLE IF NOT EXISTS customer (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        email VARCHAR(100),
        address TEXT,
        created_date DATE NOT NULL
    )
    ''')
    
    cur.close()
    conn.close()

# Routes for Staff API
@app.route('/api/staff', methods=['GET'])
def get_all_staff():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('SELECT * FROM staff')
    staff = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(staff)

@app.route('/api/staff/<int:staff_id>', methods=['GET'])
def get_staff(staff_id):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('SELECT * FROM staff WHERE id = %s', (staff_id,))
    staff = cur.fetchone()
    cur.close()
    conn.close()
    
    if staff is None:
        return jsonify({"error": "Staff not found"}), 404
        
    return jsonify(staff)

@app.route('/api/staff', methods=['POST'])
def add_staff():
    data = request.json
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    cur.execute(
        'INSERT INTO staff (name, position, phone, join_date) VALUES (%s, %s, %s, %s) RETURNING *',
        (data['name'], data['position'], data['phone'], datetime.fromisoformat(data['joinDate'].split('T')[0]))
    )
    new_staff = cur.fetchone()
    
    cur.close()
    conn.close()
    
    return jsonify(new_staff), 201

@app.route('/api/staff/<int:staff_id>', methods=['PUT'])
def update_staff(staff_id):
    data = request.json
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    cur.execute(
        'UPDATE staff SET name = %s, position = %s, phone = %s, join_date = %s WHERE id = %s RETURNING *',
        (data['name'], data['position'], data['phone'], 
         datetime.fromisoformat(data['joinDate'].split('T')[0]), staff_id)
    )
    updated_staff = cur.fetchone()
    
    cur.close()
    conn.close()
    
    if updated_staff is None:
        return jsonify({"error": "Staff not found"}), 404
        
    return jsonify(updated_staff)

@app.route('/api/staff/<int:staff_id>', methods=['DELETE'])
def delete_staff(staff_id):
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute('DELETE FROM staff WHERE id = %s', (staff_id,))
    deleted = cur.rowcount > 0
    
    cur.close()
    conn.close()
    
    if not deleted:
        return jsonify({"error": "Staff not found"}), 404
        
    return jsonify({"message": "Staff deleted successfully"}), 200

# Routes for Raw Materials API
@app.route('/api/raw-materials', methods=['GET'])
def get_all_raw_materials():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('SELECT * FROM raw_material')
    materials = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(materials)

@app.route('/api/raw-materials/<int:material_id>', methods=['GET'])
def get_raw_material(material_id):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('SELECT * FROM raw_material WHERE id = %s', (material_id,))
    material = cur.fetchone()
    cur.close()
    conn.close()
    
    if material is None:
        return jsonify({"error": "Material not found"}), 404
        
    return jsonify(material)

@app.route('/api/raw-materials', methods=['POST'])
def add_raw_material():
    data = request.json
    print("Received raw material data:", data)  # Debug print
    
    # Checking for the right field names
    required_fields = ['name', 'weight', 'unit', 'receivedDate']
    for field in required_fields:
        if field not in data:
            return jsonify({"error": f"Missing required field: {field}"}), 400
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        # Updated query - removed material_type parameter
        cur.execute(
            'INSERT INTO raw_material (name, weight, unit, received_date) VALUES (%s, %s, %s, %s) RETURNING *',
            (data['name'], float(data['weight']), data['unit'], 
             datetime.fromisoformat(data['receivedDate'].split('T')[0]))
        )
        new_material = cur.fetchone()
    except Exception as e:
        conn.close()
        return jsonify({"error": str(e)}), 500
    
    cur.close()
    conn.close()
    
    return jsonify(new_material), 201

@app.route('/api/raw-materials/<int:material_id>', methods=['PUT'])
def update_raw_material(material_id):
    data = request.json
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    # Updated query - removed material_type parameter
    cur.execute(
        'UPDATE raw_material SET name = %s, weight = %s, unit = %s, received_date = %s WHERE id = %s RETURNING *',
        (data['name'], float(data['weight']), data['unit'],
         datetime.fromisoformat(data['receivedDate'].split('T')[0]), material_id)
    )
    updated_material = cur.fetchone()
    
    cur.close()
    conn.close()
    
    if updated_material is None:
        return jsonify({"error": "Material not found"}), 404
        
    return jsonify(updated_material)

@app.route('/api/raw-materials/<int:material_id>', methods=['DELETE'])
def delete_raw_material(material_id):
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute('DELETE FROM raw_material WHERE id = %s', (material_id,))
    deleted = cur.rowcount > 0
    
    cur.close()
    conn.close()
    
    if not deleted:
        return jsonify({"error": "Material not found"}), 404
        
    return jsonify({"message": "Raw material deleted successfully"}), 200

# Routes for Raw Materials Issue API
@app.route('/api/raw-materials/issue', methods=['POST'])
def issue_raw_material():
    data = request.json
    
    required_fields = ['materialId', 'staffId', 'quantity', 'unit']
    for field in required_fields:
        if field not in data:
            return jsonify({"error": f"Missing required field: {field}"}), 400
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        # Check if material exists and has enough quantity
        cur.execute('SELECT * FROM raw_material WHERE id = %s', (data['materialId'],))
        material = cur.fetchone()
        
        if not material:
            conn.close()
            return jsonify({"error": "Material not found"}), 404
        
        if material['weight'] < data['quantity']:
            conn.close()
            return jsonify({"error": "Not enough material available"}), 400
        
        # Deduct the issued quantity from the material
        cur.execute(
            'UPDATE raw_material SET weight = weight - %s WHERE id = %s',
            (data['quantity'], data['materialId'])
        )
        
        # In a real app, you'd record this issue in an issues table
        # For now, just return success
        
        # Get staff name for the receipt
        cur.execute('SELECT name FROM staff WHERE id = %s', (data['staffId'],))
        staff = cur.fetchone()
        
        issue_data = {
            "materialId": data['materialId'],
            "materialName": material['name'],
            "staffId": data['staffId'],
            "staffName": staff['name'] if staff else "Unknown",
            "quantity": data['quantity'],
            "unit": data['unit'],
            "date": data.get('issueDate', datetime.now().strftime('%Y-%m-%d')),
            "notes": data.get('notes', '')
        }
        
    except Exception as e:
        conn.close()
        return jsonify({"error": str(e)}), 500
    
    cur.close()
    conn.close()
    
    return jsonify(issue_data), 200

# Routes for Gold Balls API
@app.route('/api/gold-balls', methods=['GET'])
def get_all_gold_balls():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('''
        SELECT gb.*, s.name as staff_name, rm.name as raw_material_name 
        FROM gold_balls gb 
        LEFT JOIN staff s ON gb.staff_id = s.id
        LEFT JOIN raw_material rm ON gb.raw_material_id = rm.id
    ''')
    gold_balls = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(gold_balls)

@app.route('/api/gold-balls', methods=['POST'])
def add_gold_balls():
    data = request.json
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        cur.execute(
            'INSERT INTO gold_balls (raw_material_id, name, quantity, weight, unit, produced_date, staff_id, notes) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING *',
            (data['rawMaterialId'], data.get('name', 'Unnamed'), data['quantity'], float(data['weight']), data['unit'],
             datetime.fromisoformat(data['producedDate'].split('T')[0]), data['staffId'], data.get('notes'))
        )
        new_gold_balls = cur.fetchone()
        
        # Get staff name and raw material name
        if new_gold_balls:
            cur.execute('SELECT name FROM staff WHERE id = %s', (new_gold_balls['staff_id'],))
            staff = cur.fetchone()
            if staff:
                new_gold_balls['staff_name'] = staff['name']
                
            cur.execute('SELECT name FROM raw_material WHERE id = %s', (new_gold_balls['raw_material_id'],))
            raw_material = cur.fetchone()
            if raw_material:
                new_gold_balls['raw_material_name'] = raw_material['name']
                
    except Exception as e:
        conn.close()
        return jsonify({"error": str(e)}), 500
    
    cur.close()
    conn.close()
    
    return jsonify(new_gold_balls), 201

# Routes for Gold Balls Issue API
@app.route('/api/gold-balls/issue', methods=['POST', 'OPTIONS'])
def issue_gold_balls():
    # Handle OPTIONS request for CORS
    if request.method == 'OPTIONS':
        response = jsonify({'status': 'ok'})
        response.headers.add('Access-Control-Allow-Origin', '*')
        response.headers.add('Access-Control-Allow-Headers', 'Content-Type')
        response.headers.add('Access-Control-Allow-Methods', 'POST')
        return response
    
    data = request.json
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        # Get the gold ball record
        cur.execute('SELECT * FROM gold_balls WHERE id = %s', (data['goldBallsId'],))
        gold_ball = cur.fetchone()
        
        if not gold_ball:
            conn.close()
            return jsonify({"error": "Gold ball not found"}), 404
        
        # Check if weight to issue is provided and valid
        issue_weight = data.get('weight', gold_ball['weight'])
        if float(issue_weight) > gold_ball['weight']:
            conn.close()
            return jsonify({"error": "Cannot issue more weight than available"}), 400
        
        # Update gold ball to mark as issued
        cur.execute(
            'UPDATE gold_balls SET is_issued = TRUE WHERE id = %s',
            (data['goldBallsId'],)
        )
        
        # Create an issue record (in a real application, you'd create a separate table)
        issue_data = {
            "goldBallsId": data['goldBallsId'],
            "receivingStaffId": data['receivingStaffId'],
            "name": data['name'],
            "issueDate": data['issueDate'],
            "notes": data.get('notes', ''),
            "weight": issue_weight,
            "unit": gold_ball['unit']
        }
        
        # Get staff names for the receipt
        cur.execute('SELECT name FROM staff WHERE id = %s', (data['receivingStaffId'],))
        receiving_staff = cur.fetchone()
        if receiving_staff:
            issue_data['receivingStaffName'] = receiving_staff['name']
        
        cur.execute('SELECT name FROM staff WHERE id = %s', (gold_ball['staff_id'],))
        issuing_staff = cur.fetchone()
        if issuing_staff:
            issue_data['issuingStaffName'] = issuing_staff['name']
        
    except Exception as e:
        conn.close()
        return jsonify({"error": str(e)}), 500
    
    cur.close()
    conn.close()
    
    return jsonify(issue_data), 200

# Routes for Designed Balls API
@app.route('/api/designed-balls', methods=['GET'])
def get_all_designed_balls():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('''
        SELECT db.*, s.name as staff_name, gb.quantity as gold_balls_quantity
        FROM designed_balls db 
        LEFT JOIN staff s ON db.staff_id = s.id
        LEFT JOIN gold_balls gb ON db.gold_balls_id = gb.id
    ''')
    designed_balls = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(designed_balls)

@app.route('/api/designed-balls', methods=['POST'])
def add_designed_balls():
    data = request.json
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        cur.execute(
            'INSERT INTO designed_balls (gold_balls_id, design_type, quantity, weight, unit, produced_date, staff_id, notes) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING *',
            (data['goldBallsId'], data['designType'], data['quantity'], float(data['weight']), data['unit'],
             datetime.fromisoformat(data['producedDate'].split('T')[0]), data['staffId'], data.get('notes'))
        )
        new_designed_balls = cur.fetchone()
        
        # Get staff name and gold balls info
        if new_designed_balls:
            cur.execute('SELECT name FROM staff WHERE id = %s', (new_designed_balls['staff_id'],))
            staff = cur.fetchone()
            if staff:
                new_designed_balls['staff_name'] = staff['name']
                
            cur.execute('SELECT quantity FROM gold_balls WHERE id = %s', (new_designed_balls['gold_balls_id'],))
            gold_balls = cur.fetchone()
            if gold_balls:
                new_designed_balls['gold_balls_quantity'] = gold_balls['quantity']
                
    except Exception as e:
        conn.close()
        return jsonify({"error": str(e)}), 500
    
    cur.close()
    conn.close()
    
    return jsonify(new_designed_balls), 201

# Routes for Finished Products API
@app.route('/api/finished-products', methods=['GET'])
def get_all_finished_products():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('''
        SELECT fp.*, s.name as staff_name 
        FROM finished_product fp 
        LEFT JOIN staff s ON fp.staff_id = s.id
    ''')
    products = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(products)

@app.route('/api/finished-products/<int:product_id>', methods=['GET'])
def get_finished_product(product_id):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('''
        SELECT fp.*, s.name as staff_name 
        FROM finished_product fp 
        LEFT JOIN staff s ON fp.staff_id = s.id
        WHERE fp.id = %s
    ''', (product_id,))
    product = cur.fetchone()
    cur.close()
    conn.close()
    
    if product is None:
        return jsonify({"error": "Product not found"}), 404
        
    return jsonify(product)

@app.route('/api/finished-products', methods=['POST'])
def add_finished_product():
    data = request.json
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        cur.execute(
            'INSERT INTO finished_product (name, weight, unit, received_date, staff_id, product_type, source_id, source_type) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) RETURNING *',
            (data['name'], float(data['weight']), data['unit'],
             datetime.fromisoformat(data['receivedDate'].split('T')[0]), data.get('staffId'),
             data.get('productType', 'general'), data.get('sourceId'), data.get('sourceType'))
        )
        new_product = cur.fetchone()
        
        # Get staff name if staff_id is provided
        if new_product['staff_id']:
            cur.execute('SELECT name FROM staff WHERE id = %s', (new_product['staff_id'],))
            staff = cur.fetchone()
            if staff:
                new_product['staff_name'] = staff['name']
    except Exception as e:
        conn.close()
        return jsonify({"error": str(e)}), 500
    
    cur.close()
    conn.close()
    
    return jsonify(new_product), 201

# Additional endpoints for the manufacturing workflow
@app.route('/api/workflow/material-types', methods=['GET'])
def get_material_types():
    return jsonify([
        {"id": "langdi", "name": "Langdi (Gold Bar)"},
        {"id": "gold_balls", "name": "Gold Balls"},
        {"id": "designed_balls", "name": "Designed Gold Balls"}
    ])

@app.route('/api/workflow/design-types', methods=['GET'])
def get_design_types():
    return jsonify([
        {"id": "plain", "name": "Plain"},
        {"id": "engraved", "name": "Engraved"},
        {"id": "textured", "name": "Textured"},
        {"id": "filigree", "name": "Filigree"},
        {"id": "meenakari", "name": "Meenakari"}
    ])

@app.route('/api/workflow/product-types', methods=['GET'])
def get_product_types():
    return jsonify([
        {"id": "gold_balls", "name": "Gold Balls"},
        {"id": "designed_balls", "name": "Designed Balls"},
        {"id": "mala", "name": "Gold Chain (Mala)"}
    ])

# Routes for Sales API
@app.route('/api/sales', methods=['GET'])
def get_all_sales():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('''
        SELECT s.*, fp.name as product_name
        FROM sale s
        LEFT JOIN finished_product fp ON s.product_id = fp.id
    ''')
    sales = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(sales)

@app.route('/api/sales/<int:sale_id>', methods=['GET'])
def get_sale(sale_id):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('''
        SELECT s.*, fp.name as product_name
        FROM sale s
        LEFT JOIN finished_product fp ON s.product_id = fp.id
        WHERE s.id = %s
    ''', (sale_id,))
    sale = cur.fetchone()
    cur.close()
    conn.close()
    
    if sale is None:
        return jsonify({"error": "Sale not found"}), 404
        
    return jsonify(sale)

@app.route('/api/sales', methods=['POST'])
def add_sale():
    data = request.json
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    cur.execute(
        'INSERT INTO sale (date, customer, product_id, amount, weight, payment_method, notes) VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING *',
        (datetime.fromisoformat(data['date'].split('T')[0]), data['customer'], data['productId'],
         float(data['amount']), float(data['weight']), data['paymentMethod'], data.get('notes'))
    )
    new_sale = cur.fetchone()
    
    # Get product name
    if new_sale['product_id']:
        cur.execute('SELECT name FROM finished_product WHERE id = %s', (new_sale['product_id'],))
        product = cur.fetchone()
        if product:
            new_sale['product_name'] = product['name']
    
    cur.close()
    conn.close()
    
    return jsonify(new_sale), 201

@app.route('/api/sales/<int:sale_id>', methods=['PUT'])
def update_sale(sale_id):
    data = request.json
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    cur.execute(
        'UPDATE sale SET date = %s, customer = %s, product_id = %s, amount = %s, weight = %s, payment_method = %s, notes = %s WHERE id = %s RETURNING *',
        (datetime.fromisoformat(data['date'].split('T')[0]), data['customer'], data['productId'],
         float(data['amount']), float(data['weight']), data['paymentMethod'], data.get('notes'), sale_id)
    )
    updated_sale = cur.fetchone()
    
    if updated_sale:
        # Get product name
        if updated_sale['product_id']:
            cur.execute('SELECT name FROM finished_product WHERE id = %s', (updated_sale['product_id'],))
            product = cur.fetchone()
            if product:
                updated_sale['product_name'] = product['name']
    
    cur.close()
    conn.close()
    
    if updated_sale is None:
        return jsonify({"error": "Sale not found"}), 404
        
    return jsonify(updated_sale)

@app.route('/api/sales/<int:sale_id>', methods=['DELETE'])
def delete_sale(sale_id):
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute('DELETE FROM sale WHERE id = %s', (sale_id,))
    deleted = cur.rowcount > 0
    
    cur.close()
    conn.close()
    
    if not deleted:
        return jsonify({"error": "Sale not found"}), 404
        
    return jsonify({"message": "Sale deleted successfully"}), 200

# Routes for Customers API
@app.route('/api/customers', methods=['GET'])
def get_all_customers():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('SELECT * FROM customer')
    customers = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(customers)

@app.route('/api/customers/<int:customer_id>', methods=['GET'])
def get_customer(customer_id):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute('SELECT * FROM customer WHERE id = %s', (customer_id,))
    customer = cur.fetchone()
    cur.close()
    conn.close()
    
    if customer is None:
        return jsonify({"error": "Customer not found"}), 404
        
    return jsonify(customer)

@app.route('/api/customers', methods=['POST'])
def add_customer():
    data = request.json
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    cur.execute(
        'INSERT INTO customer (name, phone, email, address, created_date) VALUES (%s, %s, %s, %s, %s) RETURNING *',
        (data['name'], data['phone'], data.get('email'), data.get('address'), datetime.now().date())
    )
    new_customer = cur.fetchone()
    
    cur.close()
    conn.close()
    
    return jsonify(new_customer), 201

@app.route('/api/customers/<int:customer_id>', methods=['PUT'])
def update_customer(customer_id):
    data = request.json
    
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    cur.execute(
        'UPDATE customer SET name = %s, phone = %s, email = %s, address = %s WHERE id = %s RETURNING *',
        (data['name'], data['phone'], data.get('email'), data.get('address'), customer_id)
    )
    updated_customer = cur.fetchone()
    
    cur.close()
    conn.close()
    
    if updated_customer is None:
        return jsonify({"error": "Customer not found"}), 404
        
    return jsonify(updated_customer)

@app.route('/api/customers/<int:customer_id>', methods=['DELETE'])
def delete_customer(customer_id):
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute('DELETE FROM customer WHERE id = %s', (customer_id,))
    deleted = cur.rowcount > 0
    
    cur.close()
    conn.close()
    
    if not deleted:
        return jsonify({"error": "Customer not found"}), 404
        
    return jsonify({"message": "Customer deleted successfully"}), 200

# Dashboard API endpoints
@app.route('/api/dashboard/summary', methods=['GET'])
def get_dashboard_summary():
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    # Get total raw materials weight
    cur.execute('SELECT COALESCE(SUM(weight), 0) as total_weight FROM raw_material')
    raw_materials = cur.fetchone()['total_weight']
    
    # Get total finished products weight
    cur.execute('SELECT COALESCE(SUM(weight), 0) as total_weight FROM finished_product')
    finished_products = cur.fetchone()['total_weight']
    
    # Get total sales amount
    cur.execute('SELECT COALESCE(SUM(amount), 0) as total_amount, COUNT(*) as count FROM sale')
    sales_data = cur.fetchone()
    
    # Get active staff count
    cur.execute('SELECT COUNT(*) as count FROM staff')
    staff_count = cur.fetchone()['count']
    
    # Get recent transactions
    cur.execute('''
        SELECT 'raw_material' as type, rm.name, rm.weight, rm.received_date as date, rm.supplier as related_entity 
        FROM raw_material rm
        UNION
        SELECT 'finished_product' as type, fp.name, fp.weight, fp.received_date as date, s.name as related_entity
        FROM finished_product fp
        LEFT JOIN staff s ON fp.staff_id = s.id
        UNION
        SELECT 'sale' as type, fp.name, s.weight, s.date, s.customer as related_entity
        FROM sale s
        LEFT JOIN finished_product fp ON s.product_id = fp.id
        ORDER BY date DESC
        LIMIT 5
    ''')
    recent_transactions = cur.fetchall()
    
    # Get staff activity (products created by staff)
    cur.execute('''
        SELECT s.id, s.name, COUNT(fp.id) as products_created
        FROM staff s
        LEFT JOIN finished_product fp ON s.id = fp.staff_id
        GROUP BY s.id, s.name
        ORDER BY products_created DESC
        LIMIT 5
    ''')
    staff_activity = cur.fetchall()
    
    # Get monthly operations data for chart
    cur.execute('''
        SELECT 
            TO_CHAR(date_trunc('month', rm.received_date), 'Mon') as month,
            SUM(rm.weight) as raw_materials
        FROM raw_material rm
        WHERE rm.received_date >= NOW() - INTERVAL '6 months'
        GROUP BY date_trunc('month', rm.received_date)
        ORDER BY date_trunc('month', rm.received_date)
    ''')
    raw_materials_monthly = cur.fetchall()
    
    cur.execute('''
        SELECT 
            TO_CHAR(date_trunc('month', fp.received_date), 'Mon') as month,
            SUM(fp.weight) as finished_products
        FROM finished_product fp
        WHERE fp.received_date >= NOW() - INTERVAL '6 months'
        GROUP BY date_trunc('month', fp.received_date)
        ORDER BY date_trunc('month', fp.received_date)
    ''')
    finished_products_monthly = cur.fetchall()
    
    cur.execute('''
        SELECT 
            TO_CHAR(date_trunc('month', s.date), 'Mon') as month,
            SUM(s.amount) as sales
        FROM sale s
        WHERE s.date >= NOW() - INTERVAL '6 months'
        GROUP BY date_trunc('month', s.date)
        ORDER BY date_trunc('month', s.date)
    ''')
    sales_monthly = cur.fetchall()
    
    # Combine monthly data for chart
    months = []
    for i in range(6):
        month = datetime.now().replace(day=1)
        month = month.replace(month=month.month - i if month.month > i else 12 - (i - month.month))
        months.append(month.strftime('%b'))
    
    months.reverse()
    chart_data = []
    
    for month in months:
        data_point = {"name": month, "rawMaterials": 0, "finishedProducts": 0, "sales": 0}
        
        for rm in raw_materials_monthly:
            if rm['month'] == month:
                data_point["rawMaterials"] = float(rm['raw_materials'])
        
        for fp in finished_products_monthly:
            if fp['month'] == month:
                data_point["finishedProducts"] = float(fp['finished_products'])
        
        for s in sales_monthly:
            if s['month'] == month:
                data_point["sales"] = float(s['sales']) / 10000  # Convert to 10k units for chart
        
        chart_data.append(data_point)
    
    cur.close()
    conn.close()
    
    return jsonify({
        "rawMaterials": {
            "value": raw_materials,
            "trend": {
                "value": "12%",
                "positive": True
            }
        },
        "finishedProducts": {
            "value": finished_products,
            "trend": {
                "value": "8%",
                "positive": True
            }
        },
        "sales": {
            "value": sales_data['total_amount'],
            "count": sales_data['count'],
            "trend": {
                "value": "4%",
                "positive": False
            }
        },
        "staff": {
            "value": staff_count,
            "onLeave": 0
        },
        "chartData": chart_data,
        "recentTransactions": recent_transactions,
        "staffActivity": staff_activity
    })

# Add a route to check if API is running
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "message": "API is running"})

if __name__ == '__main__':
    init_db()
    app.run(debug=True)
