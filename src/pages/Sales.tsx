import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { CalendarIcon, Plus } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

// API functions
const fetchSales = async () => {
  const response = await fetch('http://localhost:5000/api/sales');
  if (!response.ok) throw new Error('Failed to fetch sales');
  return response.json();
};

const fetchFinishedProducts = async () => {
  const response = await fetch('http://localhost:5000/api/finished-products');
  if (!response.ok) throw new Error('Failed to fetch products');
  return response.json();
};

const fetchCustomers = async () => {
  const response = await fetch('http://localhost:5000/api/customers');
  if (!response.ok) throw new Error('Failed to fetch customers');
  return response.json();
};

const addSale = async (sale) => {
  const response = await fetch('http://localhost:5000/api/sales', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sale)
  });
  if (!response.ok) throw new Error('Failed to add sale');
  return response.json();
};

const Sales = () => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [date, setDate] = useState(new Date());
  const [customer, setCustomer] = useState(null);
  const [productId, setProductId] = useState(0);
  const [rate, setRate] = useState(0);
  const [weight, setWeight] = useState(0);
  const [totalGold, setTotalGold] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('gold-995');
  const [notes, setNotes] = useState('');
  
  const queryClient = useQueryClient();

  // Fetch sales
  const { data: sales = [], isLoading: isSalesLoading } = useQuery({
    queryKey: ['sales'],
    queryFn: fetchSales
  });

  // Fetch products
  const { data: products = [], isLoading: isProductsLoading } = useQuery({
    queryKey: ['finished-products'],
    queryFn: fetchFinishedProducts
  });

  // Fetch customers
  const { data: customers = [], isLoading: isCustomersLoading } = useQuery({
    queryKey: ['customers'],
    queryFn: fetchCustomers
  });

  // Add sale mutation
  const addSaleMutation = useMutation({
    mutationFn: addSale,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success('Sale recorded successfully');
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error(`Error adding sale: ${error.message}`);
    }
  });

  // Reset form
  const resetForm = () => {
    setDate(new Date());
    setCustomer(null);
    setProductId(0);
    setRate(0);
    setWeight(0);
    setTotalGold(0);
    setPaymentMethod('gold-995');
    setNotes('');
  };

  // Handle product selection and auto-fill weight
  const handleProductChange = (selectedProductId) => {
    const numProductId = parseInt(selectedProductId);
    setProductId(numProductId);
    
    const selectedProduct = products.find(product => product.id === numProductId);
    if (selectedProduct) {
      setWeight(selectedProduct.weight || 0);
      calculateTotalGold(selectedProduct.weight || 0, rate);
    }
  };

  // Calculate total gold based on weight and rate
  const calculateTotalGold = (productWeight, rateValue) => {
    const weightNum = parseFloat(productWeight) || 0;
    const rateNum = parseFloat(rateValue) || 0;
    
    const total = weightNum * rateNum;
    setTotalGold(total.toFixed(3));
  };

  // Handle rate change
  const handleRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setRate(value === "" ? 0 : parseFloat(value));
  };

  // Handle form submit
  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!customer) {
      toast.error('Please select a customer');
      return;
    }

    if (productId <= 0) {
      toast.error('Please select a product');
      return;
    }

    if (rate <= 0) {
      toast.error('Rate must be greater than zero');
      return;
    }

    if (totalGold <= 0) {
      toast.error('Total gold amount must be greater than zero');
      return;
    }

    const sale = {
      date: format(date, 'yyyy-MM-dd'),
      customerId: customer.id,
      productId,
      rate,
      weight,
      totalGold,
      paymentMethod,
      notes: notes || undefined
    };

    addSaleMutation.mutate(sale);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Sales</h1>
            <p className="text-muted-foreground">Record sales and view sales history.</p>
          </div>
          <Button onClick={() => setIsDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Record New Sale
          </Button>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Sales History</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Weight</TableHead>
                  <TableHead>Rate</TableHead>
                  <TableHead>Total Gold</TableHead>
                  <TableHead>Payment Method</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isSalesLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-4">Loading sales...</TableCell>
                  </TableRow>
                ) : sales.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-4">No sales recorded yet.</TableCell>
                  </TableRow>
                ) : (
                  sales.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell>{new Date(sale.date).toLocaleDateString()}</TableCell>
                      <TableCell>
                        {customers.find(c => c.id === sale.customerId)?.name || 'Unknown'}
                      </TableCell>
                      <TableCell>
                        {products.find(p => p.id === sale.productId)?.name || 'Unknown'}
                      </TableCell>
                      <TableCell>{sale.weight} g</TableCell>
                      <TableCell>{sale.rate || 'N/A'}</TableCell>
                      <TableCell>{sale.totalGold || sale.amount} g</TableCell>
                      <TableCell className="capitalize">
                        {sale.paymentMethod === 'gold-995' ? 'Gold 995' : 
                         sale.paymentMethod === 'gold-999' ? 'Gold 999' : 
                         sale.paymentMethod}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Add Sale Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Record New Sale</DialogTitle>
              <DialogDescription>
                Enter the details of the sale below.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                {/* Date Field */}
                <div className="grid gap-2">
                  <Label htmlFor="date">Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        id="date"
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "PPP") : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={(newDate) => newDate && setDate(newDate)}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Customer Field */}
                <div className="grid gap-2">
                  <Label htmlFor="customer">Customer</Label>
                  <Select 
                    onValueChange={(value) => {
                      const selectedCustomer = customers.find(c => c.id === parseInt(value));
                      setCustomer(selectedCustomer);
                    }}
                  >
                    <SelectTrigger id="customer">
                      <SelectValue placeholder="Select customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {isCustomersLoading ? (
                        <SelectItem value="loading" disabled>Loading customers...</SelectItem>
                      ) : customers.length === 0 ? (
                        <SelectItem value="none" disabled>No customers found</SelectItem>
                      ) : (
                        customers.map((c) => (
                          <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Product Field */}
                <div className="grid gap-2">
                  <Label htmlFor="product">Product</Label>
                  <Select onValueChange={handleProductChange}>
                    <SelectTrigger id="product">
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      {isProductsLoading ? (
                        <SelectItem value="loading" disabled>Loading products...</SelectItem>
                      ) : products.length === 0 ? (
                        <SelectItem value="none" disabled>No products found</SelectItem>
                      ) : (
                        products.map((p) => (
                          <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Weight Field */}
                <div className="grid gap-2">
                  <Label htmlFor="weight">Weight (g)</Label>
                  <Input
                    id="weight"
                    type="number"
                    step="0.01"
                    value={weight}
                    onChange={(e) => {
                      const newWeight = parseFloat(e.target.value) || 0;
                      setWeight(newWeight);
                      calculateTotalGold(newWeight, rate);
                    }}
                  />
                </div>

                {/* Rate Field */}
                <div className="grid gap-2">
                  <Label htmlFor="rate">Rate</Label>
                  <Input
                    id="rate"
                    type="number"
                    step="0.01"
                    value={rate}
                    onChange={handleRateChange}
                    placeholder="Enter rate (e.g., 0.95)"
                  />
                </div>

                {/* Total Gold Field */}
                <div className="grid gap-2">
                  <Label htmlFor="totalGold">Total Gold (g) to Receive</Label>
                  <Input
                    id="totalGold"
                    type="number"
                    step="0.01"
                    value={totalGold}
                    readOnly
                    className="bg-muted"
                  />
                </div>

                {/* Payment Method */}
                <div className="grid gap-2">
                  <Label htmlFor="paymentMethod">Payment Method</Label>
                  <RadioGroup 
                    defaultValue={paymentMethod}
                    onValueChange={setPaymentMethod}
                    className="flex space-x-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="gold-995" id="gold-995" />
                      <Label htmlFor="gold-995">Gold 995</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="gold-999" id="gold-999" />
                      <Label htmlFor="gold-999">Gold 999</Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Notes Field */}
                <div className="grid gap-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional notes about this sale"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Record Sale</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default Sales;
