
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import os

app = Flask(__name__)
CORS(app)

# Database configuration
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', 'postgresql://postgres:postgres@localhost/gold_factory')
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

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True)
