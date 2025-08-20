import React from 'react';
import { Link, useLocation } from 'wouter';
import { Home, Camera, Clock, BarChart3, User } from 'lucide-react';

const BottomNavigation: React.FC = () => {
  const [location] = useLocation();

  const navItems = [
    { path: '/home', icon: Home, label: 'Home' },
    { path: '/scan', icon: Camera, label: 'Scan' },
    { path: '/dashboard', icon: BarChart3, label: 'Analytics' },
    { path: '/history', icon: Clock, label: 'History' },
    { path: '/profile', icon: User, label: 'Profile' }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-4 py-2 safe-area-pb backdrop-blur-xl z-50">
      <div className="flex justify-around items-center">
        {navItems.map((item) => {
          const isActive = location === item.path;
          const Icon = item.icon;
          
          return (
            <Link key={item.path} href={item.path}>
              <div className={`flex flex-col items-center space-y-1 p-2 rounded-lg transition-all duration-200 ${
                isActive ? 'text-primary bg-primary/10' : 'text-muted-foreground hover:text-primary hover:bg-primary/5'
              }`}>
                <Icon className="w-6 h-6" fill={isActive ? 'currentColor' : 'none'} />
                <span className="text-xs font-medium">{item.label}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNavigation;
