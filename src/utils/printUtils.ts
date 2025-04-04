
/**
 * Utility for handling receipt printing functionality
 * Compatible with printers connected via RS-232
 */

// Function to format the current date and time for receipts
export const formatDateTime = (): string => {
  const now = new Date();
  return now.toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

// Function to generate a unique receipt number
export const generateReceiptNumber = (): string => {
  const now = new Date();
  const timestamp = now.getTime().toString().slice(-6);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `RCN-${timestamp}-${random}`;
};

// Class to handle printer communication
class ReceiptPrinter {
  // This would contain the actual RS-232 communication logic
  // For now, we'll simulate the printing process
  
  static async printReceipt(receiptContent: string): Promise<boolean> {
    // In a real implementation, this would use a library to communicate
    // with the printer via RS-232 port
    
    console.log('Printing receipt via RS-232...');
    console.log('Receipt content:', receiptContent);
    
    // Simulate printer communication delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return true; // Return success
  }
}

// Function to generate raw materials issue receipt
export const generateRawMaterialsReceipt = (data: {
  staff: string;
  material: string;
  quantity: number;
  unit: string;
  date: string;
  notes?: string;
}): string => {
  const receiptNumber = generateReceiptNumber();
  const dateTime = formatDateTime();
  
  return `
===========================================
            RATNARAJ CNC
===========================================
RAW MATERIALS ISSUE RECEIPT
===========================================
Receipt No: ${receiptNumber}
Date & Time: ${dateTime}
-------------------------------------------
Staff: ${data.staff}
Material: ${data.material}
Quantity: ${data.quantity} ${data.unit}
Issue Date: ${data.date}
${data.notes ? `Notes: ${data.notes}` : ''}
-------------------------------------------
Received By: ________________________

Authorized Signature: _______________
===========================================
  `;
};

// Function to generate finished product receipt
export const generateFinishedProductReceipt = (data: {
  staff: string;
  product: string;
  material: string;
  weight: number;
  unit: string;
  date: string;
  notes?: string;
}): string => {
  const receiptNumber = generateReceiptNumber();
  const dateTime = formatDateTime();
  
  return `
===========================================
            RATNARAJ CNC
===========================================
FINISHED PRODUCT RECEIPT
===========================================
Receipt No: ${receiptNumber}
Date & Time: ${dateTime}
-------------------------------------------
Staff: ${data.staff}
Product: ${data.product}
Material: ${data.material}
Weight: ${data.weight} ${data.unit}
Received Date: ${data.date}
${data.notes ? `Quality Notes: ${data.notes}` : ''}
-------------------------------------------
Received By: ________________________

Authorized Signature: _______________
===========================================
  `;
};

// Function to generate sales receipt
export const generateSalesReceipt = (data: {
  customer: string;
  product: string;
  weight: number;
  unit: string;
  rate: number;
  total: number;
  date: string;
  paymentMethod?: string;
}): string => {
  const receiptNumber = generateReceiptNumber();
  const dateTime = formatDateTime();
  
  return `
===========================================
            RATNARAJ CNC
===========================================
SALES RECEIPT
===========================================
Receipt No: ${receiptNumber}
Date & Time: ${dateTime}
-------------------------------------------
Customer: ${data.customer}
Product: ${data.product}
Weight: ${data.weight} ${data.unit}
Rate: ₹${data.rate.toFixed(2)}/${data.unit}
-------------------------------------------
Total Amount: ₹${data.total.toFixed(2)}
Payment Method: ${data.paymentMethod || 'Cash'}
-------------------------------------------
Thank you for your business!

Authorized Signature: _______________
===========================================
  `;
};

// Main function to print a receipt
export const printReceipt = async (
  type: 'raw-materials' | 'finished-product' | 'sale',
  data: any
): Promise<boolean> => {
  try {
    let receiptContent = '';
    
    if (type === 'raw-materials') {
      receiptContent = generateRawMaterialsReceipt(data);
    } else if (type === 'finished-product') {
      receiptContent = generateFinishedProductReceipt(data);
    } else if (type === 'sale') {
      receiptContent = generateSalesReceipt(data);
    }
    
    if (!receiptContent) {
      throw new Error('Failed to generate receipt content');
    }
    
    // Print the receipt using the printer class
    const success = await ReceiptPrinter.printReceipt(receiptContent);
    
    return success;
  } catch (error) {
    console.error('Error printing receipt:', error);
    return false;
  }
};

// Function to show a print preview (for debugging or UI display)
export const showReceiptPreview = (receiptContent: string): void => {
  // Create a new window with the receipt content
  const printWindow = window.open('', '_blank', 'width=400,height=600');
  
  if (printWindow) {
    printWindow.document.write(`
      <html>
        <head>
          <title>Receipt Preview</title>
          <style>
            body {
              font-family: monospace;
              padding: 20px;
              white-space: pre;
              line-height: 1.2;
            }
          </style>
        </head>
        <body>
          ${receiptContent}
        </body>
      </html>
    `);
    printWindow.document.close();
  }
};
