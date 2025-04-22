
import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { generateSalesReceipt2, printReceipt } from '@/utils/printUtils';
import { Trash2, Printer } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

interface Product {
  id: string;
  name: string;
  weight: number;
  unit: string;
}

interface Customer {
  id: number;
  name: string;
}

const fetchSalesHistory = async () => {
  const response = await fetch('http://localhost:5000/api/sales/history');
  if (!response.ok) throw new Error('Failed to fetch sales history');
  return response.json();
};

const fetchCustomers = async () => {
  const response = await fetch('http://localhost:5000/api/customers');
  if (!response.ok) throw new Error('Failed to fetch customers');
  return response.json();
};

const deleteSale = async (id: number) => {
  const response = await fetch(`http://localhost:5000/api/sales/${id}`, {
    method: 'DELETE'
  });
  if (!response.ok) throw new Error('Failed to delete sale');
  return response.json();
};

const SalePage = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [customer, setCustomer] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [weight, setWeight] = useState<number>(0);
  const [unit, setUnit] = useState<string>('g');
  const [rate, setRate] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('gold_995');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [date, setDate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch customers data
  const { data: customers = [], isLoading: loadingCustomers } = useQuery({
    queryKey: ['customers'],
    queryFn: fetchCustomers
  });

  // Calculate total whenever weight or rate changes
  useEffect(() => {
    const calculatedTotal = weight * rate;
    setTotal(calculatedTotal);
  }, [weight, rate]);

  // Set today's date as default when component mounts
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setDate(today);
  }, []);

  // Fetch products when component mounts
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/finished-products');
        if (!response.ok) {
          throw new Error('Failed to fetch products');
        }
        const data = await response.json();
        setProducts(data);
      } catch (error) {
        console.error('Error fetching products:', error);
        toast({
          title: "Error",
          description: "Failed to load products. Server might be offline.",
          variant: "destructive"
        });
      }
    };

    fetchProducts();
  }, [toast]);

  const handleWeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Parse the string value to a number before setting it
    const value = parseFloat(e.target.value);
    setWeight(isNaN(value) ? 0 : value);
  };

  const handleRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Parse the string value to a number before setting it
    const value = parseFloat(e.target.value);
    setRate(isNaN(value) ? 0 : value);
  };

  const handleSale = async () => {
    if (!customer || !selectedProduct || !weight || !rate || !total) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before processing the sale.",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      // Get product details
      const product = products.find(p => p.id === selectedProduct);
      if (!product) {
        throw new Error('Selected product not found');
      }

      const saleData = {
        customer,
        productId: parseInt(selectedProduct),
        weight,
        unit,
        amount: total, // This is the calculated total gold to receive
        paymentMethod,
        date,
        notes
      };

      // Submit sale to API
      const response = await fetch('http://localhost:5000/api/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(saleData),
      });

      if (!response.ok) {
        throw new Error('Failed to process sale');
      }

      const result = await response.json();

      // Print receipt
      await printReceipt('sale', generateSalesReceipt2({
        customer,
        product: product.name,
        weight,
        unit,
        rate,
        total,
        paymentMethod: paymentMethod === 'gold_995' ? 'Gold 995' : 'Gold 999',
        date,
        notes
      }));

      toast({
        title: "Success",
        description: "Sale processed successfully and receipt printed.",
      });

      // Reset form
      setCustomer('');
      setSelectedProduct('');
      setWeight(0);
      setRate(0);
      setTotal(0);
      setNotes('');
      
      // Reset date to today
      const today = new Date().toISOString().split('T')[0];
      setDate(today);

      // Refresh sales history data
      queryClient.invalidateQueries({ queryKey: ['sales-history'] });

    } catch (error) {
      console.error('Error processing sale:', error);
      toast({
        title: "Error",
        description: "Failed to process sale. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const { data: salesHistory = [], isLoading: loadingSalesHistory } = useQuery({
    queryKey: ['sales-history'],
    queryFn: fetchSalesHistory
  });

  const deleteSaleMutation = useMutation({
    mutationFn: deleteSale,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-history'] });
      toast({ title: "Success", description: "Sale deleted successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete sale",
        variant: "destructive"
      });
    }
  });

  const printSaleReceipt = async (sale: any) => {
    try {
      await printReceipt('sale', generateSalesReceipt2({
        customer: sale.customer_name,
        product: sale.product_name,
        weight: sale.weight,
        unit: sale.unit,
        rate: sale.amount / sale.weight, // Calculate rate from total and weight
        total: sale.amount,
        paymentMethod: 'Gold', // Default since we don't store this in history
        date: new Date(sale.sale_date).toISOString().split('T')[0],
        notes: sale.notes || ''
      }));
      
      toast({
        title: "Success",
        description: "Receipt printed successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to print receipt.",
        variant: "destructive"
      });
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sales</h1>
          <p className="text-muted-foreground">Process a new sale and generate receipt</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>New Sale</CardTitle>
            <CardDescription>Enter the sale information</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="customer">Customer Name</Label>
                  <Select value={customer} onValueChange={setCustomer}>
                    <SelectTrigger id="customer">
                      <SelectValue placeholder="Select customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {loadingCustomers ? (
                        <SelectItem value="loading" disabled>Loading customers...</SelectItem>
                      ) : customers.length === 0 ? (
                        <SelectItem value="none" disabled>No customers available</SelectItem>
                      ) : (
                        customers.map((customer: Customer) => (
                          <SelectItem key={customer.id} value={customer.name}>
                            {customer.name}
                          </SelectItem>
                        ))
                      )}
                      <SelectItem value="new">+ Add new customer</SelectItem>
                    </SelectContent>
                  </Select>
                  {customer === "new" && (
                    <Input 
                      className="mt-2"
                      placeholder="Enter new customer name"
                      onChange={(e) => setCustomer(e.target.value)}
                    />
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="product">Product</Label>
                  <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                    <SelectTrigger id="product">
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.length === 0 ? (
                        <SelectItem value="none" disabled>No products available</SelectItem>
                      ) : (
                        products.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name} ({product.weight}{product.unit})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="weight">Weight</Label>
                  <div className="flex space-x-2">
                    <Input 
                      id="weight" 
                      type="number" 
                      value={weight || ''} 
                      onChange={handleWeightChange}
                      placeholder="0.0"
                    />
                    <Select value={unit} onValueChange={setUnit}>
                      <SelectTrigger className="w-20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="g">g</SelectItem>
                        <SelectItem value="kg">kg</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rate">Rate</Label>
                  <Input 
                    id="rate" 
                    type="number" 
                    value={rate || ''} 
                    onChange={handleRateChange}
                    placeholder="0.0"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="total">Total Gold to Receive</Label>
                  <Input 
                    id="total" 
                    type="number" 
                    value={total || ''} 
                    readOnly 
                    className="bg-muted"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="paymentMethod">Payment Method</Label>
                  <RadioGroup 
                    id="paymentMethod" 
                    value={paymentMethod} 
                    onValueChange={setPaymentMethod} 
                    className="flex space-x-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="gold_995" id="gold_995" />
                      <Label htmlFor="gold_995">Gold 995</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="gold_999" id="gold_999" />
                      <Label htmlFor="gold_999">Gold 999</Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input 
                    id="date" 
                    type="date" 
                    value={date} 
                    onChange={(e) => setDate(e.target.value)} 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Input 
                  id="notes" 
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)} 
                  placeholder="Optional notes about this sale"
                />
              </div>
            </div>
          </CardContent>
          <CardFooter className="justify-end">
            <Button onClick={handleSale} disabled={isLoading}>
              {isLoading ? "Processing..." : "Process Sale"}
            </Button>
          </CardFooter>
        </Card>

        {/* Sales History */}
        <Card>
          <CardHeader>
            <CardTitle>Sales History</CardTitle>
            <CardDescription>Track all sales transactions</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingSalesHistory ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900" />
              </div>
            ) : (
              <div className="rounded-md border">
                <table className="min-w-full divide-y divide-border">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Customer</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Product</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Weight</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Total Gold</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-background">
                    {salesHistory.map((sale: any) => (
                      <tr key={sale.id}>
                        <td className="px-4 py-3 text-sm">{new Date(sale.sale_date).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-sm">{sale.customer_name}</td>
                        <td className="px-4 py-3 text-sm">{sale.product_name}</td>
                        <td className="px-4 py-3 text-sm">{sale.weight} {sale.unit}</td>
                        <td className="px-4 py-3 text-sm">{sale.amount}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end space-x-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => printSaleReceipt(sale)}
                              title="Print Receipt"
                            >
                              <Printer className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteSaleMutation.mutate(sale.id)}
                              disabled={deleteSaleMutation.isPending}
                              title="Delete Sale"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {salesHistory.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">
                          No sales recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default SalePage;
