
import React from 'react';
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DrawerClose } from "@/components/ui/drawer";

interface StaffFormProps {
  initialData?: {
    id?: number;
    name?: string;
    position?: string;
    phone?: string;
    joinDate?: string;
  } | null;
  isEditing: boolean;
  onSuccess: () => void;
}

export function StaffForm({ initialData, isEditing, onSuccess }: StaffFormProps) {
  const form = useForm({
    defaultValues: {
      name: initialData?.name || '',
      position: initialData?.position || '',
      phone: initialData?.phone || '',
      joinDate: initialData?.joinDate || new Date().toISOString().split('T')[0]
    }
  });

  const onSubmit = async (data: any) => {
    try {
      // This would connect to your Flask API
      if (isEditing && initialData?.id) {
        // Update existing staff member
        // await fetch(`http://localhost:5000/api/staff/${initialData.id}`, {
        //   method: 'PUT',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify(data)
        // });
        console.log('Updating staff:', data);
      } else {
        // Add new staff member
        // await fetch('http://localhost:5000/api/staff', {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify(data)
        // });
        console.log('Creating staff:', data);
      }
      
      onSuccess();
      alert(`Staff ${isEditing ? 'updated' : 'added'} successfully! (API not connected yet)`);
    } catch (error) {
      console.error('Error saving staff:', error);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="px-6 pb-6 space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter staff name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="position"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Position</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Gold Smith, Polisher" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone Number</FormLabel>
              <FormControl>
                <Input placeholder="Enter phone number" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="joinDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Join Date</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <DrawerClose asChild>
          <Button type="submit" className="w-full bg-gold hover:bg-gold/90">
            {isEditing ? 'Update Staff' : 'Add Staff'}
          </Button>
        </DrawerClose>
      </form>
    </Form>
  );
}
