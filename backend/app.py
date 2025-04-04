
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# Database configuration
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', 'postgresql://postgres:dumbo@2711vk@localhost/gold_factory')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# Models
class Staff(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    position = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    join_date = db.Column(db.Date, nullable=False)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'position': self.position,
            'phone': self.phone,
            'joinDate': self.join_date.isoformat()
        }

class RawMaterial(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    weight = db.Column(db.Float, nullable=False)
    unit = db.Column(db.String(10), nullable=False)
    purity = db.Column(db.String(50))
    received_date = db.Column(db.Date, nullable=False)
    supplier = db.Column(db.String(100))
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'weight': self.weight,
            'unit': self.unit,
            'purity': self.purity,
            'receivedDate': self.received_date.isoformat() if self.received_date else None,
            'supplier': self.supplier
        }

class FinishedProduct(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    weight = db.Column(db.Float, nullable=False)
    unit = db.Column(db.String(10), nullable=False)
    received_date = db.Column(db.Date, nullable=False)
    staff_id = db.Column(db.Integer, db.ForeignKey('staff.id'))
    
    staff = db.relationship('Staff', backref='products')
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'weight': self.weight,
            'unit': self.unit,
            'receivedDate': self.received_date.isoformat() if self.received_date else None,
            'staff': self.staff.name if self.staff else None,
            'staffId': self.staff_id
        }

class Sale(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    date = db.Column(db.Date, nullable=False)
    customer = db.Column(db.String(100), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey('finished_product.id'))
    amount = db.Column(db.Float, nullable=False)
    weight = db.Column(db.Float, nullable=False)  # Added weight field
    payment_method = db.Column(db.String(50), nullable=False)
    notes = db.Column(db.Text)
    
    product = db.relationship('FinishedProduct')
    
    def to_dict(self):
        return {
            'id': self.id,
            'date': self.date.isoformat() if self.date else None,
            'customer': self.customer,
            'productId': self.product_id,
            'product': self.product.name if self.product else None,
            'amount': self.amount,
            'weight': self.weight,  # Include weight in response
            'paymentMethod': self.payment_method,
            'notes': self.notes
        }

# Routes for Staff API
@app.route('/api/staff', methods=['GET'])
def get_all_staff():
    staff = Staff.query.all()
    return jsonify([s.to_dict() for s in staff])

@app.route('/api/staff/<int:staff_id>', methods=['GET'])
def get_staff(staff_id):
    staff = Staff.query.get_or_404(staff_id)
    return jsonify(staff.to_dict())

@app.route('/api/staff', methods=['POST'])
def add_staff():
    data = request.json
    
    new_staff = Staff(
        name=data['name'],
        position=data['position'],
        phone=data['phone'],
        join_date=datetime.fromisoformat(data['joinDate'].split('T')[0])
    )
    
    db.session.add(new_staff)
    db.session.commit()
    
    return jsonify(new_staff.to_dict()), 201

@app.route('/api/staff/<int:staff_id>', methods=['PUT'])
def update_staff(staff_id):
    staff = Staff.query.get_or_404(staff_id)
    data = request.json
    
    staff.name = data['name']
    staff.position = data['position']
    staff.phone = data['phone']
    staff.join_date = datetime.fromisoformat(data['joinDate'].split('T')[0])
    
    db.session.commit()
    
    return jsonify(staff.to_dict())

@app.route('/api/staff/<int:staff_id>', methods=['DELETE'])
def delete_staff(staff_id):
    staff = Staff.query.get_or_404(staff_id)
    db.session.delete(staff)
    db.session.commit()
    
    return jsonify({"message": "Staff deleted successfully"}), 200

# Routes for Raw Materials API
@app.route('/api/raw-materials', methods=['GET'])
def get_all_raw_materials():
    materials = RawMaterial.query.all()
    return jsonify([m.to_dict() for m in materials])

@app.route('/api/raw-materials/<int:material_id>', methods=['GET'])
def get_raw_material(material_id):
    material = RawMaterial.query.get_or_404(material_id)
    return jsonify(material.to_dict())

@app.route('/api/raw-materials', methods=['POST'])
def add_raw_material():
    data = request.json
    
    new_material = RawMaterial(
        name=data['name'],
        weight=float(data['weight']),
        unit=data['unit'],
        purity=data.get('purity'),
        received_date=datetime.fromisoformat(data['receivedDate'].split('T')[0]),
        supplier=data.get('supplier')
    )
    
    db.session.add(new_material)
    db.session.commit()
    
    return jsonify(new_material.to_dict()), 201

@app.route('/api/raw-materials/<int:material_id>', methods=['PUT'])
def update_raw_material(material_id):
    material = RawMaterial.query.get_or_404(material_id)
    data = request.json
    
    material.name = data['name']
    material.weight = float(data['weight'])
    material.unit = data['unit']
    material.purity = data.get('purity')
    material.received_date = datetime.fromisoformat(data['receivedDate'].split('T')[0])
    material.supplier = data.get('supplier')
    
    db.session.commit()
    
    return jsonify(material.to_dict())

@app.route('/api/raw-materials/<int:material_id>', methods=['DELETE'])
def delete_raw_material(material_id):
    material = RawMaterial.query.get_or_404(material_id)
    db.session.delete(material)
    db.session.commit()
    
    return jsonify({"message": "Raw material deleted successfully"}), 200

# Routes for Finished Products API
@app.route('/api/finished-products', methods=['GET'])
def get_all_finished_products():
    products = FinishedProduct.query.all()
    return jsonify([p.to_dict() for p in products])

@app.route('/api/finished-products/<int:product_id>', methods=['GET'])
def get_finished_product(product_id):
    product = FinishedProduct.query.get_or_404(product_id)
    return jsonify(product.to_dict())

@app.route('/api/finished-products', methods=['POST'])
def add_finished_product():
    data = request.json
    
    new_product = FinishedProduct(
        name=data['name'],
        weight=float(data['weight']),
        unit=data['unit'],
        received_date=datetime.fromisoformat(data['receivedDate'].split('T')[0]),
        staff_id=data.get('staffId')
    )
    
    db.session.add(new_product)
    db.session.commit()
    
    return jsonify(new_product.to_dict()), 201

@app.route('/api/finished-products/<int:product_id>', methods=['PUT'])
def update_finished_product(product_id):
    product = FinishedProduct.query.get_or_404(product_id)
    data = request.json
    
    product.name = data['name']
    product.weight = float(data['weight'])
    product.unit = data['unit']
    product.received_date = datetime.fromisoformat(data['receivedDate'].split('T')[0])
    product.staff_id = data.get('staffId')
    
    db.session.commit()
    
    return jsonify(product.to_dict())

@app.route('/api/finished-products/<int:product_id>', methods=['DELETE'])
def delete_finished_product(product_id):
    product = FinishedProduct.query.get_or_404(product_id)
    db.session.delete(product)
    db.session.commit()
    
    return jsonify({"message": "Finished product deleted successfully"}), 200

# Routes for Sales API
@app.route('/api/sales', methods=['GET'])
def get_all_sales():
    sales = Sale.query.all()
    return jsonify([s.to_dict() for s in sales])

@app.route('/api/sales/<int:sale_id>', methods=['GET'])
def get_sale(sale_id):
    sale = Sale.query.get_or_404(sale_id)
    return jsonify(sale.to_dict())

@app.route('/api/sales', methods=['POST'])
def add_sale():
    data = request.json
    
    new_sale = Sale(
        date=datetime.fromisoformat(data['date'].split('T')[0]),
        customer=data['customer'],
        product_id=data['productId'],
        amount=float(data['amount']),
        weight=float(data['weight']),  # Store the weight
        payment_method=data['paymentMethod'],
        notes=data.get('notes')
    )
    
    db.session.add(new_sale)
    db.session.commit()
    
    return jsonify(new_sale.to_dict()), 201

@app.route('/api/sales/<int:sale_id>', methods=['PUT'])
def update_sale(sale_id):
    sale = Sale.query.get_or_404(sale_id)
    data = request.json
    
    sale.date = datetime.fromisoformat(data['date'].split('T')[0])
    sale.customer = data['customer']
    sale.product_id = data['productId']
    sale.amount = float(data['amount'])
    sale.weight = float(data['weight'])  # Update the weight
    sale.payment_method = data['paymentMethod']
    sale.notes = data.get('notes')
    
    db.session.commit()
    
    return jsonify(sale.to_dict())

@app.route('/api/sales/<int:sale_id>', methods=['DELETE'])
def delete_sale(sale_id):
    sale = Sale.query.get_or_404(sale_id)
    db.session.delete(sale)
    db.session.commit()
    
    return jsonify({"message": "Sale deleted successfully"}), 200

# Add a route to check if API is running
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "message": "API is running"})

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True)
