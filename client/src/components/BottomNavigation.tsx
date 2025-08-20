import React from 'react';
import { Link, useLocation } from 'wouter';
import { Home, Camera, Clock } from 'lucide-react';

const BottomNavigation: React.FC = () => {
  const [location] = useLocation();

  const navItems = [
    { path: '/home', icon: Home, label: 'Home' },
    { path: '/scan', icon: Camera, label: 'Scan' },
    { path: '/history', icon: Clock, label: 'History' }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-6 py-3 safe-area-pb">
      <div className="flex justify-around items-center">
        {navItems.map((item) => {
          const isActive = location === item.path;
          const Icon = item.icon;
          
          return (
            <Link key={item.path} href={item.path}>
              <a className={`flex flex-col items-center space-y-1 transition-colors duration-200 ${
                isActive ? 'text-primary' : 'text-gray-400 hover:text-primary'
              }`}>
                <Icon className="w-6 h-6" fill={isActive ? 'currentColor' : 'none'} />
                <span className="text-xs font-medium">{item.label}</span>
              </a>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNavigation;
