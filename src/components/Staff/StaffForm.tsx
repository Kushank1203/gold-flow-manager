
import React from 'react';
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DrawerClose } from "@/components/ui/drawer";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

// Create a schema for staff validation
const staffSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  position: z.string().min(2, "Position must be at least 2 characters"),
  phone: z.string().min(6, "Phone number must be at least 6 characters"),
  joinDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "Please enter a valid date",
  })
});

type StaffFormData = z.infer<typeof staffSchema>;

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
  const form = useForm<StaffFormData>({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      name: initialData?.name || '',
      position: initialData?.position || '',
      phone: initialData?.phone || '',
      joinDate: initialData?.joinDate || new Date().toISOString().split('T')[0]
    }
  });

  // Mutation for creating a new staff member
  const createStaffMutation = useMutation({
    mutationFn: async (data: StaffFormData) => {
      const response = await fetch('http://localhost:5000/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        throw new Error('Failed to create staff');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast.success("Staff member added successfully!");
      onSuccess();
    },
    onError: (error) => {
      toast.error("Failed to add staff member");
      console.error('Error saving staff:', error);
    }
  });

  // Mutation for updating an existing staff member
  const updateStaffMutation = useMutation({
    mutationFn: async (data: StaffFormData) => {
      if (!initialData?.id) throw new Error("Missing staff ID");
      
      const response = await fetch(`http://localhost:5000/api/staff/${initialData.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        throw new Error('Failed to update staff');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast.success("Staff member updated successfully!");
      onSuccess();
    },
    onError: (error) => {
      toast.error("Failed to update staff member");
      console.error('Error updating staff:', error);
    }
  });

  const onSubmit = async (data: StaffFormData) => {
    if (isEditing && initialData?.id) {
      updateStaffMutation.mutate(data);
    } else {
      createStaffMutation.mutate(data);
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
          <Button 
            type="submit" 
            className="w-full bg-gold hover:bg-gold/90"
            disabled={createStaffMutation.isPending || updateStaffMutation.isPending}
          >
            {(createStaffMutation.isPending || updateStaffMutation.isPending) ? 'Processing...' : 
             isEditing ? 'Update Staff' : 'Add Staff'}
          </Button>
        </DrawerClose>
      </form>
    </Form>
  );
}
