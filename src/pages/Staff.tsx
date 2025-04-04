
import React, { useState } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { UserPlus, Pencil, Trash2 } from 'lucide-react';
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { useQuery } from '@tanstack/react-query';
import { StaffForm } from '@/components/Staff/StaffForm';

// This would be fetched from your Flask API
const fetchStaff = async () => {
  // For now, return mock data
  // Later this would be: return await fetch('http://localhost:5000/api/staff').then(res => res.json())
  return [
    { id: 1, name: "Rajesh Kumar", position: "Gold Smith", phone: "9876543210", joinDate: "2023-01-15" },
    { id: 2, name: "Priya Sharma", position: "Polisher", phone: "8765432109", joinDate: "2023-02-20" },
    { id: 3, name: "Amit Singh", position: "Setter", phone: "7654321098", joinDate: "2023-03-10" },
  ];
};

const Staff = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<any>(null);
  
  const { data: staff = [], isLoading, error, refetch } = useQuery({
    queryKey: ['staff'],
    queryFn: fetchStaff
  });

  const handleEdit = (staffMember: any) => {
    setSelectedStaff(staffMember);
    setIsEditing(true);
  };

  const handleAddNew = () => {
    setSelectedStaff(null);
    setIsEditing(false);
  };

  const handleDelete = async (id: number) => {
    // This would call your Flask API to delete the staff member
    // await fetch(`http://localhost:5000/api/staff/${id}`, { method: 'DELETE' });
    console.log(`Delete staff with ID: ${id}`);
    // After successful deletion, refetch the data
    // refetch();
    alert(`Staff with ID ${id} would be deleted (API not connected yet)`);
  };

  if (isLoading) return <MainLayout><p className="p-4">Loading staff data...</p></MainLayout>;
  if (error) return <MainLayout><p className="p-4 text-red-500">Error loading staff data</p></MainLayout>;

  return (
    <MainLayout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Staff Management</h1>
        <Drawer>
          <DrawerTrigger asChild>
            <Button onClick={handleAddNew} className="bg-gold hover:bg-gold/90 text-white">
              <UserPlus className="mr-2 h-4 w-4" />
              Add New Staff
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>{isEditing ? 'Edit Staff Member' : 'Add New Staff Member'}</DrawerTitle>
              <DrawerDescription>
                {isEditing 
                  ? 'Update the information for this staff member.' 
                  : 'Fill out the form below to add a new staff member to your team.'}
              </DrawerDescription>
            </DrawerHeader>
            <StaffForm 
              initialData={selectedStaff} 
              isEditing={isEditing} 
              onSuccess={() => {
                refetch();
              }} 
            />
            <DrawerFooter>
              <DrawerClose asChild>
                <Button variant="outline">Cancel</Button>
              </DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Staff List</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Position</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Join Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((staffMember) => (
                <TableRow key={staffMember.id}>
                  <TableCell>{staffMember.id}</TableCell>
                  <TableCell>{staffMember.name}</TableCell>
                  <TableCell>{staffMember.position}</TableCell>
                  <TableCell>{staffMember.phone}</TableCell>
                  <TableCell>{new Date(staffMember.joinDate).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Drawer>
                        <DrawerTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleEdit(staffMember)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </DrawerTrigger>
                        <DrawerContent>
                          <DrawerHeader>
                            <DrawerTitle>Edit Staff Member</DrawerTitle>
                            <DrawerDescription>
                              Update the information for this staff member.
                            </DrawerDescription>
                          </DrawerHeader>
                          <StaffForm 
                            initialData={selectedStaff} 
                            isEditing={true} 
                            onSuccess={() => {
                              refetch();
                            }} 
                          />
                          <DrawerFooter>
                            <DrawerClose asChild>
                              <Button variant="outline">Cancel</Button>
                            </DrawerClose>
                          </DrawerFooter>
                        </DrawerContent>
                      </Drawer>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={() => handleDelete(staffMember.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </MainLayout>
  );
};

export default Staff;
