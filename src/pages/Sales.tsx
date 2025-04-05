
import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, ShoppingCart, Printer, Plus } from 'lucide-react';
import { toast } from "sonner";
import { printReceipt, generateSalesReceipt, showReceiptPreview } from '@/utils/printUtils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// API functions
const fetchFinishedProducts = async () => {
  try {
    const response = await fetch('http://localhost:5000/api/finished-products');
    if (!response.ok) throw new Error('Network response was not ok');
    return response.json();
  } catch (error) {
    console.error('Error fetching products:', error);
    return [];
  }
};

const fetchSales = async () => {
  try {
    const response = await fetch('http://localhost:5000/api/sales');
    if (!response.ok) throw new Error('Network response was not ok');
    return response.json();
  } catch (error) {
    console.error('Error fetching sales:', error);
    return [];
  }
};

const fetchCustomers = async () => {
  try {
    const response = await fetch('http://localhost:5000/api/customers');
    if (!response.ok) throw new Error('Network response was not ok');
    return response.json();
  } catch (error) {
    console.error('Error fetching customers:', error);
    return [];
  }
};

const Sales = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [customer, setCustomer] = useState('');
  const [product, setProduct] = useState('');
  const [price, setPrice] = useState('');
  const [weight, setWeight] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [saleDate, setSaleDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const queryClient = useQueryClient();
  
  // Fetch finished products
  const { 
    data: finishedProducts = [], 
    isLoading: productsLoading 
  } = useQuery({
    queryKey: ['finishedProducts'],
    queryFn: fetchFinishedProducts
  });
  
  // Fetch sales
  const { 
    data: sales = [], 
    isLoading: salesLoading 
  } = useQuery({
    queryKey: ['sales'],
    queryFn: fetchSales
  });
  
  // Fetch customers
  const { 
    data: customers = [], 
    isLoading: customersLoading 
  } = useQuery({
    queryKey: ['customers'],
    queryFn: fetchCustomers
  });
  
  // Add sale mutation
  const addSaleMutation = useMutation({
    mutationFn: async (saleData) => {
      const response = await fetch('http://localhost:5000/api/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(saleData),
      });
      
      if (!response.ok) {
        throw new Error('Failed to add sale');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success("Sale added successfully!");
      
      // Reset form
      setCustomer('');
      setProduct('');
      setPrice('');
      setWeight('');
      setPaymentMethod('cash');
      setSaleDate(new Date().toISOString().split('T')[0]);
      setNotes('');
    },
    onError: (error) => {
      toast.error(`Error adding sale: ${error.message}`);
    }
  });
  
  // Find selected product for weight auto-fill
  useEffect(() => {
    if (product) {
      const selectedProduct = finishedProducts.find(p => p.id.toString() === product);
      if (selectedProduct) {
        setWeight(selectedProduct.weight.toString());
      }
    }
  }, [product, finishedProducts]);
  
  // Function to handle receipt generation
  const handleGenerateReceipt = () => {
    // Validate inputs
    if (!customer || !product || !price || !weight) {
      toast.error("Please fill all required fields before generating a receipt.");
      return;
    }

    const productObj = finishedProducts.find(p => p.id.toString() === product);
    const customerObj = customers.find(c => c.id.toString() === customer);
    
    if (!productObj) {
      toast.error("Selected product not found in inventory.");
      return;
    }

    const customerName = customerObj ? customerObj.name : 'Customer';

    // Calculate total price
    const priceValue = parseFloat(price);
    const weightValue = parseFloat(weight);
    const total = priceValue * weightValue;
    
    // Prepare data for receipt
    const receiptData = {
      customer: customerName,
      product: productObj.name,
      weight: weightValue,
      unit: productObj.unit,
      rate: priceValue,
      total: total,
      date: saleDate,
      paymentMethod: paymentMethod === 'cash' ? 'Cash' : 
                     paymentMethod === 'upi' ? 'UPI' : 
                     paymentMethod === 'card' ? 'Credit/Debit Card' : 'Bank Transfer'
    };

    // Generate receipt content
    const receiptContent = generateSalesReceipt(receiptData);
    
    // Show preview of the receipt
    showReceiptPreview(receiptContent);
    
    // Print the receipt
    printReceipt('sale', receiptData)
      .then(success => {
        if (success) {
          toast.success("Receipt has been sent to the printer.");
        } else {
          toast.error("Failed to print receipt. Check printer connection.");
        }
      });
  };

  // Function to handle sale completion
  const handleCompleteSale = () => {
    // Validate inputs
    if (!customer || !product || !price || !weight) {
      toast.error("Please fill all required fields before completing the sale.");
      return;
    }

    const customerObj = customers.find(c => c.id.toString() === customer);
    const customerName = customerObj ? customerObj.name : 'Customer';

    // Prepare sale data for API
    const saleData = {
      date: saleDate,
      customer: customerName,
      productId: parseInt(product),
      amount: parseFloat(price) * parseFloat(weight),
      weight: parseFloat(weight),
      paymentMethod: paymentMethod,
      notes: notes
    };

    // Submit to API using mutation
    addSaleMutation.mutate(saleData);

    // Generate and print receipt
    handleGenerateReceipt();
  };
  
  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Sales</h1>
            <p className="text-muted-foreground">Manage your sales and customer transactions.</p>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" /> 
            New Sale
          </Button>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search sales by customer or product..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select defaultValue="all">
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Product Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Products</SelectItem>
              <SelectItem value="gold">Gold Items</SelectItem>
              <SelectItem value="silver">Silver Items</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <Tabs defaultValue="new">
          <TabsList>
            <TabsTrigger value="new">New Sale</TabsTrigger>
            <TabsTrigger value="history">Sales History</TabsTrigger>
          </TabsList>
          
          <TabsContent value="new" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Create New Sale</CardTitle>
                <CardDescription>Record a new customer purchase.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="customer">Customer</Label>
                      <Select value={customer} onValueChange={setCustomer}>
                        <SelectTrigger id="customer">
                          <SelectValue placeholder="Select customer" />
                        </SelectTrigger>
                        <SelectContent>
                          {customersLoading ? (
                            <SelectItem value="loading">Loading...</SelectItem>
                          ) : customers.length === 0 ? (
                            <SelectItem value="none">No customers found</SelectItem>
                          ) : (
                            customers.map((customer: any) => (
                              <SelectItem key={customer.id} value={customer.id.toString()}>
                                {customer.name}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="contact">Contact Number</Label>
                      <Input 
                        id="contact" 
                        placeholder="Enter contact number" 
                        value={
                          customer && customers.find((c: any) => c.id.toString() === customer)?.phone || ''
                        }
                        readOnly
                        className="bg-gray-50"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="product">Product</Label>
                      <Select value={product} onValueChange={setProduct}>
                        <SelectTrigger id="product">
                          <SelectValue placeholder="Select product" />
                        </SelectTrigger>
                        <SelectContent>
                          {productsLoading ? (
                            <SelectItem value="loading">Loading...</SelectItem>
                          ) : (
                            finishedProducts.map((product: any) => (
                              <SelectItem key={product.id} value={product.id.toString()}>
                                {product.name} ({product.weight}{product.unit})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="weight">Weight (g)</Label>
                      <Input 
                        id="weight" 
                        type="number" 
                        placeholder="0.00" 
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="price">Price per unit (₹)</Label>
                      <Input 
                        id="price" 
                        type="number" 
                        placeholder="0.00" 
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="totalAmount">Total Amount (₹)</Label>
                      <Input 
                        id="totalAmount" 
                        type="number" 
                        value={price && weight ? (parseFloat(price) * parseFloat(weight)).toFixed(2) : ''}
                        readOnly
                        className="bg-gray-50"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="paymentMethod">Payment Method</Label>
                      <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                        <SelectTrigger id="paymentMethod">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cash">Cash</SelectItem>
                          <SelectItem value="upi">UPI</SelectItem>
                          <SelectItem value="card">Credit/Debit Card</SelectItem>
                          <SelectItem value="bank">Bank Transfer</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="date">Sale Date</Label>
                      <Input 
                        id="date" 
                        type="date" 
                        value={saleDate}
                        onChange={(e) => setSaleDate(e.target.value)} 
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="notes">Additional Notes</Label>
                    <Input 
                      id="notes" 
                      placeholder="Any special notes about the sale" 
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline">Cancel</Button>
                <div className="flex space-x-2">
                  <Button 
                    variant="outline" 
                    className="gap-1"
                    onClick={handleGenerateReceipt}
                  >
                    <Printer className="h-4 w-4" /> Generate Receipt
                  </Button>
                  <Button 
                    className="gap-1"
                    onClick={handleCompleteSale}
                  >
                    <ShoppingCart className="h-4 w-4" /> Complete Sale
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="history" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Sales History</CardTitle>
                <CardDescription>Record of all completed sales.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <table className="min-w-full divide-y divide-border">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Product</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Weight</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Amount</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Customer</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-background">
                      {salesLoading ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-3 text-center text-sm">Loading sales data...</td>
                        </tr>
                      ) : sales.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-3 text-center text-sm">No sales records found.</td>
                        </tr>
                      ) : (
                        sales.map((sale: any) => (
                          <tr key={sale.id}>
                            <td className="px-4 py-3 text-sm">{new Date(sale.date).toLocaleDateString()}</td>
                            <td className="px-4 py-3 text-sm">{sale.product_name}</td>
                            <td className="px-4 py-3 text-sm">{sale.weight.toFixed(2)}g</td>
                            <td className="px-4 py-3 text-sm">₹{sale.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                            <td className="px-4 py-3 text-sm">{sale.customer}</td>
                            <td className="px-4 py-3 text-right">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-8 gap-1"
                                onClick={() => {
                                  // Generate receipt for existing sale
                                  const receiptData = {
                                    customer: sale.customer,
                                    product: sale.product_name,
                                    weight: sale.weight,
                                    unit: 'g', // Default unit
                                    rate: sale.amount / sale.weight,
                                    total: sale.amount,
                                    date: sale.date,
                                    paymentMethod: sale.payment_method
                                  };
                                  const receiptContent = generateSalesReceipt(receiptData);
                                  showReceiptPreview(receiptContent);
                                }}
                              >
                                <Printer className="h-4 w-4" />
                                Print
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

export default Sales;
