import { MenuSection } from '@saleshub-tsm/types'

// menuConfig.ts
export const menuConfig: MenuSection[] = [
  {
    label: 'Home',
    items: [
      {
        label: 'Dashboard',
        icon: 'pi pi-fw pi-home',
        to: '/',
      },
    ],
  },

  // 🔥 admin ONLY
  {
    label: 'Users',
    roles: ['admin'],
    items: [
      {
        label: 'User List',
        icon: 'pi pi-fw pi-users',
        to: '/users',
      },
    ],
  },
  {
    label: 'Products',
    roles: ['admin', 'sales'],
    items: [
      {
        label: 'Product List',
        icon: 'pi pi-fw pi-tags',
        to: '/products',
        roles: ['admin', 'sales'],
      },
      {
        label: 'Bulk Upload',
        icon: 'pi pi-fw pi-upload',
        to: '/products/bulk-upload',
        roles: ['admin'],
      },
    ],
  },

  // 🔥 ALL (atau specific)
  {
    label: 'Customers',
    items: [
      {
        label: 'Customer List',
        icon: 'pi pi-fw pi-users',
        to: '/customers',
        badge: 'NEW',
      },
      {
        label: 'New Customer',
        icon: 'pi pi-fw pi-user-plus',
        type: 'action',
        commandKey: 'newCustomer',
      },
      {
        label: 'Potential Customers',
        icon: 'pi pi-fw pi-briefcase',
        to: '/customers/potential',
        roles: ['admin'],
      },
    ],
  },
  {
    label: 'Sales',
    roles: ['sales'],
    items: [
      {
        label: 'Input Order',
        icon: 'pi pi-shopping-cart',
        to: '/sales-order/input',
      },
      {
        label: 'Orders',
        icon: 'pi pi-list',
        to: '/sales-order/history',
      },
    ],
  },
  {
    label: ' Visit Status',
    roles: ['admin', 'sales'],
    items: [
      {
        label: 'Add Schedule',
        icon: 'pi pi-fw pi-calendar-plus',
        type: 'action',
        commandKey: 'addSchedule',
      },
      {
        label: 'Visit Rules',
        icon: 'pi pi-fw pi-sitemap',
        to: '/visit-rules',
        roles: ['admin'],
      },
      {
        label: 'Daily Visit Schedule',
        icon: 'pi pi-fw pi-calendar',
        to: '/visit-schedules',
      },
      {
        label: ' Visit Status',
        icon: 'pi pi-fw pi-briefcase',
        to: '/visits',
      },
      {
        label: 'Follow Ups',
        icon: 'pi pi-fw pi-send',
        to: '/follow-ups',
      },
    ],
  },
  {
    label: ' Product Survey',
    roles: ['admin', 'sales'],
    items: [
      {
        label: 'Master Product',
        roles: ['admin'],
        icon: 'pi pi-fw pi-box',
        to: '/survey/master-products',
      },
      {
        label: 'Input Survey',
        icon: 'pi pi-fw pi-pencil',
        to: '/survey/input-survey',
      },
      {
        label: 'Survey List',
        icon: 'pi pi-fw pi-list',
        to: '/survey/list',
      },
    ],
  },
  {
    label: 'Settings',
    roles: ['admin', 'sales'],
    items: [
      {
        label: 'Settings',
        icon: 'pi pi-fw pi-cog',
        to: '/settings',
        roles: ['admin'],
      },
      {
        label: 'Activity Log',
        icon: 'pi pi-fw pi-cog',
        to: '/activity-log',
      },
    ],
  },
]
