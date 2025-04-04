
import React, { useState } from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, ShoppingCart, Printer, Plus } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { printReceipt, generateSalesReceipt, showReceiptPreview } from '@/utils/printUtils';

const mockFinishedProducts = [
  { id: 1, name: 'Gold Ring 22K', weight: 8.5, unit: 'g', receivedDate: '2023-04-03', staff: 'Rohit Sharma' },
  { id: 2, name: 'Gold Chain 22K', weight: 12.3, unit: 'g', receivedDate: '2023-04-02', staff: 'Amit Kumar' },
  { id: 3, name: 'Gold Bracelet 22K', weight: 18.7, unit: 'g', receivedDate: '2023-04-01', staff: 'Priya Singh' },
  { id: 4, name: 'Silver Pendant', weight: 15.0, unit: 'g', receivedDate: '2023-03-30', staff: 'Rohit Sharma' },
];

const mockSales = [
  { id: 1, date: '2023-04-03', product: 'Gold Chain 22K', amount: 45800, customer: 'Rajesh Gupta', status: 'Completed' },
  { id: 2, date: '2023-04-02', product: 'Gold Ring 22K (Diamond)', amount: 28500, customer: 'Sunita Verma', status: 'Completed' },
  { id: 3, date: '2023-04-01', product: 'Silver Bracelet Set', amount: 12000, customer: 'Anil Shah', status: 'Completed' },
];

const Sales = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [customer, setCustomer] = useState('');
  const [product, setProduct] = useState('');
  const [price, setPrice] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [saleDate, setSaleDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const { toast } = useToast();
  
  // Function to handle receipt generation
  const handleGenerateReceipt = () => {
    // Validate inputs
    if (!customer || !product || !price) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before generating a receipt.",
        variant: "destructive"
      });
      return;
    }

    const productObj = mockFinishedProducts.find(p => p.id.toString() === product);
    
    if (!productObj) {
      toast({
        title: "Product not found",
        description: "Selected product not found in inventory.",
        variant: "destructive"
      });
      return;
    }

    const customerName = customer === '1' ? 'Rajesh Gupta' : 
                         customer === '2' ? 'Sunita Verma' : 'Anil Shah';

    // Calculate total price
    const priceValue = parseFloat(price);
    const total = priceValue * productObj.weight;
    
    // Prepare data for receipt
    const receiptData = {
      customer: customerName,
      product: productObj.name,
      weight: productObj.weight,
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
    
    // Show preview of the receipt (for development/testing)
    showReceiptPreview(receiptContent);
    
    // Print the receipt
    printReceipt('sale', receiptData)
      .then(success => {
        if (success) {
          toast({
            title: "Receipt printed",
            description: "Sale receipt has been sent to the printer.",
          });
        } else {
          toast({
            title: "Print failed",
            description: "Failed to print receipt. Check printer connection.",
            variant: "destructive"
          });
        }
      });
  };

  // Function to handle sale completion
  const handleCompleteSale = () => {
    // Validate inputs
    if (!customer || !product || !price) {
      toast({
        title: "Missing information",
        description: "Please fill all required fields before completing the sale.",
        variant: "destructive"
      });
      return;
    }

    // Here you would typically update your database
    // For now, just show success message
    toast({
      title: "Sale completed",
      description: "Product has been successfully sold to the customer.",
    });

    // Generate and print receipt
    handleGenerateReceipt();

    // Reset form
    setCustomer('');
    setProduct('');
    setPrice('');
    setPaymentMethod('cash');
    setSaleDate(new Date().toISOString().split('T')[0]);
    setNotes('');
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
                          <SelectItem value="1">Rajesh Gupta</SelectItem>
                          <SelectItem value="2">Sunita Verma</SelectItem>
                          <SelectItem value="3">Anil Shah</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="contact">Contact Number</Label>
                      <Input id="contact" placeholder="Enter contact number" />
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
                          {mockFinishedProducts.map((product) => (
                            <SelectItem key={product.id} value={product.id.toString()}>
                              {product.name} ({product.weight}{product.unit})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="price">Price (₹)</Label>
                      <Input 
                        id="price" 
                        type="number" 
                        placeholder="0.00" 
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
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
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Amount</th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">Customer</th>
                        <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-background">
                      {mockSales.map((sale) => (
                        <tr key={sale.id}>
                          <td className="px-4 py-3 text-sm">{sale.date}</td>
                          <td className="px-4 py-3 text-sm">{sale.product}</td>
                          <td className="px-4 py-3 text-sm">₹{sale.amount.toLocaleString()}</td>
                          <td className="px-4 py-3 text-sm">{sale.customer}</td>
                          <td className="px-4 py-3 text-right">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 gap-1"
                              onClick={() => {
                                // Sample receipt regeneration
                                const receiptData = {
                                  customer: sale.customer,
                                  product: sale.product,
                                  weight: sale.id * 5, // Just for demo
                                  unit: 'g',
                                  rate: sale.amount / (sale.id * 5),
                                  total: sale.amount,
                                  date: sale.date,
                                  paymentMethod: 'Cash'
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
                      ))}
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
