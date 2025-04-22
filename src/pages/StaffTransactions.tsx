import React, { useState, useMemo } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  Plus, Printer, Loader2, Trash2
} from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { printReceipt, generateRawMaterialsReceipt, generateFinishedProductReceipt } from '@/utils/printUtils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const fetchMaterials = async () => {
  const response = await fetch('http://localhost:5000/api/materials');
  if (!response.ok) throw new Error('Failed to fetch materials');
  return response.json();
};

const fetchStaff = async () => {
  const response = await fetch('http://localhost:5000/api/staff');
  if (!response.ok) throw new Error('Failed to fetch staff data');
  return response.json();
};

const fetchInventory = async () => {
  const response = await fetch('http://localhost:5000/api/inventory');
  if (!response.ok) throw new Error('Failed to fetch inventory');
  return response.json();
};

const addMaterial = async (data: any) => {
  const response = await fetch('http://localhost:5000/api/materials', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to add material');
  }
  return response.json();
};

const issueMaterial = async (data: any) => {
  const response = await fetch('http://localhost:5000/api/materials/issue', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json'},
    body: JSON.stringify(data)
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || "Failed to issue material.");
  }
  return response.json();
};

const receiveMaterial = async (data: any) => {
  const response = await fetch('http://localhost:5000/api/materials/receive', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json'},
    body: JSON.stringify(data)
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || "Failed to receive material.");
  }
  return response.json();
};

const deleteInventory = async ({action, id}: {action: string, id: number}) => {
  const response = await fetch(`http://localhost:5000/api/inventory/${action}/${id}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || "Failed to delete transaction.");
  }
  return response.json();
};

const StaffTransactions = () => {
  const {toast} = useToast();
  const queryClient = useQueryClient();

  const { data: materials = [], isLoading: loadingMaterials } = useQuery({
    queryKey: ['materials'],
    queryFn: fetchMaterials
  });
  const { data: staff = [], isLoading: loadingStaff } = useQuery({
    queryKey: ['staff'],
    queryFn: fetchStaff
  });
  const { data: inventory = [], isLoading: loadingInventory } = useQuery({
    queryKey: ['inventory'],
    queryFn: fetchInventory
  });

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newMaterialName, setNewMaterialName] = useState('');
  const [productName, setProductName] = useState('');

  const [selectedMaterialId, setSelectedMaterialId] = useState('');
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [weight, setWeight] = useState('');
  const [unit, setUnit] = useState('g');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  const [activeTab, setActiveTab] = useState('issue');

  const addMaterialMutation = useMutation({
    mutationFn: addMaterial,
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ['materials']});
      setNewMaterialName('');
      setIsAddDialogOpen(false);
      toast({title: "Success", description: "Material added."});
    },
    onError: (e: any) => {
      toast({title: "Failed", description: e.message, variant: "destructive"});
    }
  });
  
  const issueMaterialMutation = useMutation({
    mutationFn: issueMaterial,
    onSuccess: (data) => {
      queryClient.invalidateQueries({queryKey: ['inventory']});
      
      if (data.receipt_id) {
        const material = materials.find((m: any) => m.id === data.material_id);
        const staffMember = staff.find((s: any) => s.id === data.staff_id);
        
        const productDisplay = data.product_name 
          ? `${material?.name || 'Unknown'} ${data.product_name}`
          : material?.name || 'Unknown';
        
        const receiptData = generateRawMaterialsReceipt(
          staffMember?.name || 'Unknown',
          material?.name || 'Unknown',
          data.weight, 
          data.unit,
          new Date(data.issue_date).toLocaleDateString(),
          data.notes
        );
        
        setCurrentReceipt({
          type: 'issue',
          data: receiptData
        });
        
        toast({title: "Receipt Generated", description: "Receipt has been generated for this transaction."});
      }
      
      resetIssueForm();
      toast({title: "Success", description: "Material issued to staff."});
    },
    onError: (e: any) => {
      toast({title: "Error", description: e.message, variant: "destructive"});
    }
  });
  
  const receiveMaterialMutation = useMutation({
    mutationFn: receiveMaterial,
    onSuccess: (data) => {
      queryClient.invalidateQueries({queryKey: ['inventory']});
      
      if (data.receipt_id) {
        const material = materials.find((m: any) => m.id === data.material_id);
        const staffMember = staff.find((s: any) => s.id === data.staff_id);
        
        const productDisplay = data.product_name 
          ? `${material?.name || 'Unknown'} ${data.product_name}`
          : material?.name || 'Unknown';
        
        const receiptData = generateFinishedProductReceipt({
          staff: staffMember?.name || 'Unknown',
          product: productDisplay,
          material: material?.name || 'Unknown',
          weight: data.weight,
          unit: data.unit,
          date: new Date(data.receive_date).toLocaleDateString(),
          notes: data.notes
        });
        
        setCurrentReceipt({
          type: 'receive',
          data: receiptData
        });
        
        toast({title: "Receipt Generated", description: "Receipt has been generated for this transaction."});
      }
      
      resetReceiveForm();
      toast({title: "Success", description: "Material received from staff."});
    },
    onError: (e: any) => {
      toast({title: "Error", description: e.message, variant: "destructive"});
    }
  });

  const deleteTransactionMutation = useMutation({
    mutationFn: deleteInventory,
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ['inventory']});
      toast({title: "Deleted", description: "Transaction deleted"});
    },
    onError: (e: any) => {
      toast({title: "Error deleting transaction", description: e.message, variant:"destructive"});
    }
  });

  const [currentReceipt, setCurrentReceipt] = useState<{
    type: 'issue' | 'receive',
    data: any
  } | null>(null);

  const handlePrintReceipt = async () => {
    if (!currentReceipt) return;
    
    try {
      const success = await printReceipt(
        currentReceipt.type === 'issue' ? 'raw-materials' : 'finished-product', 
        currentReceipt.data
      );
      
      if (success) {
        toast({
          title: "Print Success",
          description: "Receipt has been sent to the printer"
        });
      } else {
        toast({
          title: "Print Failed",
          description: "Failed to print receipt",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Print error:', error);
      toast({
        title: "Print Error",
        description: "An error occurred while printing",
        variant: "destructive"
      });
    }
  };

  const resetIssueForm = () => {
    setSelectedMaterialId('');
    setSelectedStaffId('');
    setWeight('');
    setUnit('g');
    setDate(new Date().toISOString().split('T')[0]);
    setNotes('');
  };
  const resetReceiveForm = () => {
    setSelectedMaterialId('');
    setSelectedStaffId('');
    setWeight('');
    setUnit('g');
    setDate(new Date().toISOString().split('T')[0]);
    setNotes('');
  };

  const materialNames = useMemo(() => materials.map((m: any) => ({id: m.id, name: m.name})), [materials]);

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Staff Transactions</h1>
            <p className="text-muted-foreground">Issue raw materials or receive finished products from staff.</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="h-4 w-4" /> Add Material</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Material</DialogTitle>
                <DialogDescription>Enter material name below.</DialogDescription>
              </DialogHeader>
              <Input
                value={newMaterialName}
                onChange={e => setNewMaterialName(e.target.value)}
                placeholder="Material name"
              />
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
                <Button onClick={() => addMaterialMutation.mutate({name: newMaterialName})} disabled={addMaterialMutation.isPending}>
                  {addMaterialMutation.isPending ? "Adding..." : "Add"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        
        {currentReceipt && (
          <div className="mb-4">
            <Card className="bg-muted/30 border-dashed">
              <CardContent className="pt-4 flex justify-between items-center">
                <div>
                  <h3 className="font-medium">Receipt Generated</h3>
                  <p className="text-sm text-muted-foreground">
                    {currentReceipt.type === 'issue' 
                      ? 'Issue to staff receipt ready for printing' 
                      : 'Receive from staff receipt ready for printing'}
                  </p>
                </div>
                <Button className="gap-2" onClick={handlePrintReceipt}>
                  <Printer className="h-4 w-4" /> Print Receipt
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
        
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="issue">Issue to Staff</TabsTrigger>
            <TabsTrigger value="receive">Receive from Staff</TabsTrigger>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="history">Transaction History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="issue" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle>Issue to Staff</CardTitle>
                <CardDescription>Assign raw materials to staff members for processing.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Material</Label>
                      <Select value={selectedMaterialId} onValueChange={setSelectedMaterialId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select material"/>
                        </SelectTrigger>
                        <SelectContent>
                          {loadingMaterials ? (<SelectItem value="loading">Loading</SelectItem>)
                          : materialNames.length === 0 ? (<SelectItem value="none" disabled>No materials</SelectItem>)
                          : materialNames.map(m => (
                            <SelectItem key={m.id} value={m.id.toString()}>{m.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Weight</Label>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          placeholder="Weight"
                          value={weight}
                          onChange={e => setWeight(e.target.value)}
                        />
                        <Select value={unit} onValueChange={setUnit}>
                          <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="g">g</SelectItem>
                            <SelectItem value="kg">kg</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Staff Member</Label>
                      <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select staff"/>
                        </SelectTrigger>
                        <SelectContent>
                          {loadingStaff ? (<SelectItem value="loading">Loading</SelectItem>)
                          : staff.length === 0 ? (<SelectItem value="none">No staff</SelectItem>)
                          : staff.map((s: any) => (
                            <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Date of Issue</Label>
                      <Input
                        type="date"
                        value={date}
                        onChange={e => setDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Notes</Label>
                    <Input
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder="Add any special instructions or notes"
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={resetIssueForm}>Cancel</Button>
                <Button onClick={() =>
                  issueMaterialMutation.mutate({
                    materialId: +selectedMaterialId,
                    staffId: +selectedStaffId,
                    weight: parseFloat(weight),
                    unit,
                    issueDate: date,
                    notes: notes || undefined
                  })} disabled={issueMaterialMutation.isPending}>
                  {issueMaterialMutation.isPending ? "Processing..." : "Issue Material"}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="receive" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle>Receive from Staff</CardTitle>
                <CardDescription>Record products/materials received.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Material</Label>
                      <Select value={selectedMaterialId} onValueChange={setSelectedMaterialId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select material"/>
                        </SelectTrigger>
                        <SelectContent>
                          {loadingMaterials ? (<SelectItem value="loading">Loading</SelectItem>)
                          : materialNames.length === 0 ? (<SelectItem value="none" disabled>No materials</SelectItem>)
                          : materialNames.map(m => (
                            <SelectItem key={m.id} value={m.id.toString()}>{m.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Weight</Label>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          placeholder="Weight"
                          value={weight}
                          onChange={e => setWeight(e.target.value)}
                        />
                        <Select value={unit} onValueChange={setUnit}>
                          <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="g">g</SelectItem>
                            <SelectItem value="kg">kg</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Staff Member</Label>
                      <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select staff"/>
                        </SelectTrigger>
                        <SelectContent>
                          {loadingStaff ? (<SelectItem value="loading">Loading</SelectItem>)
                          : staff.length === 0 ? (<SelectItem value="none">No staff</SelectItem>)
                          : staff.map((s: any) => (
                            <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Date of Receive</Label>
                      <Input
                        type="date"
                        value={date}
                        onChange={e => setDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Product Name (Optional)</Label>
                    <Input
                      value={productName}
                      onChange={e => setProductName(e.target.value)}
                      placeholder="Enter product name or design"
                    />
                  </div>
                  <div>
                    <Label>Notes</Label>
                    <Input
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder="Add quality notes"
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline" onClick={resetReceiveForm}>Cancel</Button>
                <Button onClick={() => receiveMaterialMutation.mutate({
                  materialId: +selectedMaterialId,
                  staffId: +selectedStaffId,
                  productName: productName || undefined,
                  weight: parseFloat(weight),
                  unit,
                  receiveDate: date,
                  notes: notes || undefined
                })} disabled={receiveMaterialMutation.isPending}>
                  {receiveMaterialMutation.isPending ? "Processing..." : "Receive Material"}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="inventory" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle>Inventory</CardTitle>
                <CardDescription>Track material issues & receipts.</CardDescription>
              </CardHeader>
              <CardContent>
                {loadingInventory ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground"/>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <table className="min-w-full divide-y divide-border">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Material</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Weight</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Unit</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {inventory.map((txn: any) =>
                          <tr key={txn.action + txn.id}>
                            <td className="px-4 py-3 text-sm">{txn.date ? new Date(txn.date).toLocaleDateString() : '-'}</td>
                            <td className="px-4 py-3 text-sm">{txn.material_name}</td>
                            <td className="px-4 py-3 text-sm">{txn.weight}</td>
                            <td className="px-4 py-3 text-sm">{txn.unit}</td>
                            <td className="px-4 py-3 text-sm">{txn.staff_name ?? 'N/A'}</td>
                            <td className="px-4 py-3 text-sm">
                              {txn.action === "issue" && "Issue"}
                              {txn.action === "receive" && "Received"}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="history" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle>Transaction History</CardTitle>
                <CardDescription>Record of all issues & receipts. You can delete any transaction below.</CardDescription>
              </CardHeader>
              <CardContent>
                {loadingInventory ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground"/>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <table className="min-w-full divide-y divide-border">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Material</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Weight</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Unit</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Staff</th>
                          <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Action</th>
                          <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Delete</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-background">
                        {inventory.map((txn: any) =>
                          <tr key={txn.action + txn.id}>
                            <td className="px-4 py-3 text-sm">{txn.date ? new Date(txn.date).toLocaleDateString() : '-'}</td>
                            <td className="px-4 py-3 text-sm">{txn.material_name}</td>
                            <td className="px-4 py-3 text-sm">{txn.weight}</td>
                            <td className="px-4 py-3 text-sm">{txn.unit}</td>
                            <td className="px-4 py-3 text-sm">{txn.staff_name ?? 'N/A'}</td>
                            <td className="px-4 py-3 text-sm">
                              {txn.action === "issue" && "Issue"}
                              {txn.action === "receive" && "Received"}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Button variant="ghost" size="icon"
                                onClick={() => deleteTransactionMutation.mutate({action: txn.action, id: txn.id})}
                                disabled={deleteTransactionMutation.isPending}
                                title="Delete Transaction"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default StaffTransactions;
