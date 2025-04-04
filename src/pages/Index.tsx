
import React from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Home as HomeIcon } from 'lucide-react';

const Index = () => {
  return (
    <MainLayout>
      <div className="flex flex-col items-center justify-center h-[80vh]">
        <div className="flex items-center gap-3 text-4xl font-bold">
          <HomeIcon size={36} className="text-amber-500" />
          <h1>Home Page</h1>
        </div>
        <p className="mt-4 text-lg text-muted-foreground">Welcome to RatnaRaj CNC Gold Factory Management System</p>
      </div>
    </MainLayout>
  );
};

export default Index;
