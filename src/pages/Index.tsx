
import React from 'react';
import { MainLayout } from '@/components/Layout/MainLayout';
import { Home as HomeIcon, Users } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

const Index = () => {
  const dashboardCards = [
    {
      title: "Staff Management",
      description: "Manage your factory staff - add new employees, update details, or remove staff members.",
      icon: <Users size={36} className="text-amber-500" />,
      link: "/staff"
    },
    // Add more dashboard cards for other sections as needed
  ];

  return (
    <MainLayout>
      <div className="flex flex-col items-center justify-center h-[30vh] mb-12">
        <div className="flex items-center gap-3 text-4xl font-bold">
          <HomeIcon size={36} className="text-amber-500" />
          <h1>Home Page</h1>
        </div>
        <p className="mt-4 text-lg text-muted-foreground">Welcome to RatnaRaj CNC Gold Factory Management System</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {dashboardCards.map((card, index) => (
          <Card key={index} className="border-amber-200 shadow-md hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center gap-4">
              {card.icon}
              <div>
                <CardTitle>{card.title}</CardTitle>
                <CardDescription>{card.description}</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full bg-gold hover:bg-gold/90">
                <Link to={card.link}>Go to {card.title}</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </MainLayout>
  );
};

export default Index;
