export const CATEGORY_OPTIONS = [
  'Medical Equipment',
  'Medical Supplies',
  'Essential Aid',
  'Mobility & Rehabilitation',
  'General',
] as const;

export const UNIT_OPTIONS = ['Piece', 'Box', 'Pack', 'Bottle', 'Set'] as const;

export const DURATION_PRESETS = ['7 أيام', '15 يوم', 'شهر واحد', 'شهرين'] as const;

const CATEGORY_AR: Record<string, string> = {
  'Medical Equipment': 'أجهزة ومعدات طبية',
  'Medical Supplies': 'مستلزمات طبية',
  'Essential Aid': 'مساعدات أساسية',
  'Mobility & Rehabilitation': 'أدوات حركة وتأهيل',
  General: 'عام',
};

const UNIT_AR: Record<string, string> = {
  Piece: 'قطعة',
  Box: 'كرتونة',
  Pack: 'عبوة',
  Bottle: 'زجاجة',
  Set: 'طقم',
};

export function translateCategory(category: string): string {
  return CATEGORY_AR[category] || category;
}

export function translateUnit(unit: string): string {
  return UNIT_AR[unit] || unit;
}

export function translateAction(actionType: string): string {
  const map: Record<string, string> = {
    PRODUCT_ADDED: 'إضافة منتج جديد',
    PRODUCT_UPDATED: 'تحديث بيانات منتج',
    QUANTITY_INCREASED: 'زيادة الكمية',
    QUANTITY_DECREASED: 'تقليل الكمية',
    PRODUCT_DELETED: 'حذف منتج',
    PRODUCT_ISSUED: 'تسليم لعميل',
    PRODUCT_RETURNED: 'استرجاع للمخزن',
  };
  return map[actionType] ?? actionType;
}

export function formatArabicProductName(raw: string): string {
  if (!raw) return '';
  return raw.split(' / ')[0].trim();
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('ar-EG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export const t = {
  brand: 'أمانة',
  brandFull: 'أمانة – الجمعية الشرعية',
  tagline: 'إدارة الموارد، دعم الحياة.',
  navDashboard: 'الرئيسية',
  navInventory: 'المخزن',
  navActivity: 'سجل النشاط',
  logout: 'خروج',
  logoutFull: 'تسجيل الخروج',
  staffAccounts: 'الموظفون',

  // Login & Setup
  loginTitle: 'تسجيل الدخول للمخزن',
  loginSubtitle: 'نظام إدارة مخزن الجمعية الشرعية للمستلزمات الطبية والإنسانية',
  setupTitle: 'إعداد حساب المدير لأول مرة',
  setupSubtitle: 'أنشئ حساب مدير المخزن للبدء. لن يُسمح بالتسجيل العام بعد ذلك.',
  username: 'اسم المستخدم',
  password: 'كلمة المرور',
  usernamePlaceholder: 'أدخل اسم المستخدم',
  passwordPlaceholder: 'أدخل كلمة المرور',
  signIn: 'تسجيل الدخول',
  createAdmin: 'إنشاء حساب المدير والبدء',
  orContinueWith: 'أو',
  googleSignIn: 'الدخول بحساب Google',
  signingIn: 'جارٍ التحقق...',

  // Dashboard
  dashboardTitle: 'الرئيسية',
  dashboardSubtitle: 'متابعة سريعة للمخزون والقطع الصادرة للعملاء',
  totalProductTypes: 'أنواع المنتجات',
  totalItemsInWarehouse: 'القطع بالمخزن',
  activeIssuedItems: 'مع العملاء حالياً',
  recentProductsTitle: 'أحدث المنتجات',
  recentActivitiesTitle: 'آخر النشاطات',
  viewAllInventory: 'فتح المخزن',
  viewAllActivities: 'كل النشاطات',
  noRecentProducts: 'لا توجد منتجات مسجلة بعد.',
  noRecentActivities: 'لا توجد نشاطات مسجلة بعد.',

  // Inventory
  inventoryTitle: 'المخزن',
  inventorySubtitle: 'إدارة المنتجات والأجهزة المسلمة للعملاء',
  tabAvailableStock: 'المتوفر بالمخزن',
  tabIssuedLoans: 'الصادر للعملاء',
  addNewProduct: 'إضافة منتج جديد',
  searchPlaceholder: 'ابحث باسم المنتج...',
  allCategories: 'كل الفئات',
  availableQty: 'المتوفر',
  increaseQty: 'زيادة الكمية',
  issueToClient: 'تسليم لعميل',
  edit: 'تعديل',
  delete: 'حذف',
  noProductsFound: 'لا توجد منتجات مطابقة لبحثك.',
  clearFilters: 'مسح البحث',

  // Issue / Loan Modal & List
  issueModalTitle: 'تسليم منتج لعميل',
  issueQuantityLabel: 'الكمية *',
  recipientNameLabel: 'اسم العميل *',
  recipientNamePlaceholder: 'الاسم الثلاثي للعميل',
  recipientPhoneLabel: 'رقم الهاتف *',
  recipientPhonePlaceholder: '01012345678',
  usageDurationLabel: 'مدة الاستخدام *',
  usageDurationPlaceholder: 'مثال: 15 يوم أو شهر واحد',
  notesLabel: 'ملاحظات (اختياري)',
  notesPlaceholder: 'العنوان أو أي تفاصيل إضافية...',
  confirmIssue: 'تأكيد التسليم',
  issueValidationError: 'يرجى إدخال اسم العميل ورقم الهاتف ومدة الاستخدام بشكل صحيح.',
  insufficientStockError: 'الكمية المطلوبة أكبر من المتوفر بالمخزن.',
  loansFilterActive: 'لدى العملاء',
  loansFilterReturned: 'المُسترجعة',
  loansFilterAll: 'الكل',
  loansSearchPlaceholder: 'ابحث باسم العميل أو رقم الهاتف أو المنتج...',
  noLoansFound: 'لا توجد مستلزمات صادرة مطابقة لبحثك.',
  outWithClientsLabel: 'لدى العملاء',
  clientLabel: 'العميل',
  phoneLabel: 'الهاتف',
  durationLabel: 'المدة',
  issuedByLabel: 'سلّمها',
  returnedByLabel: 'استلمها',
  statusActive: 'مع العميل',
  statusReturned: 'تم الاسترجاع',
  returnToStock: 'استرجاع للمخزن',
  returning: 'جارٍ الاسترجاع...',
  returnModalTitle: 'تأكيد استرجاع من عميل',
  returnQuantityLabel: 'الكمية المُسترجعة *',
  returnNotesLabel: 'ملاحظات الاسترجاع / حالة الجهاز (اختياري)',
  returnNotesPlaceholder: 'مثال: تم الاستلام بحالة سليمة، أو اسم الشخص المُرجِع...',
  confirmReturnBtn: 'تأكيد الاسترجاع وإضافة للمخزن',
  invalidReturnQty: 'يرجى إدخال كمية استرجاع صحيحة لا تتجاوز الكمية التي مع العميل.',

  // Product Form
  addProductTitle: 'إضافة منتج جديد',
  editProductTitle: 'تعديل المنتج',
  productNameLabel: 'اسم المنتج *',
  productNamePlaceholder: 'مثال: أنبوبة أكسجين',
  categoryLabel: 'الفئة',
  quantityLabel: 'الكمية',
  unitLabel: 'الوحدة',
  descriptionLabel: 'الوصف (اختياري)',
  descriptionPlaceholder: 'وصف مختصر للمنتج أو حالته...',
  imageUrlLabel: 'رابط صورة المنتج (اختياري)',
  imageUrlPlaceholder: 'https://...',
  saveChanges: 'حفظ التغييرات',
  saveProduct: 'إضافة المنتج',
  cancel: 'إلغاء',
  saving: 'جارٍ الحفظ...',
  productNameRequired: 'يرجى إدخال اسم المنتج.',

  // Delete Modal
  deleteConfirmTitle: 'تأكيد حذف المنتج',
  deleteConfirmBody: 'هل أنت متأكد من حذف هذا المنتج من المخزن؟ لا يمكن التراجع عن هذا الإجراء.',
  confirmDelete: 'نعم، حذف المنتج',

  // Activity Log
  activityTitle: 'سجل النشاط',
  activitySubtitle: 'جميع عمليات الإضافة والتعديل والتسليم والاسترجاع',
  colAction: 'العملية',
  colProduct: 'المنتج والتفاصيل',
  colChange: 'التغير',
  colUser: 'الموظف',
  colTime: 'الوقت',
  noChange: '—',
  refresh: 'تحديث',

  // Staff Management
  staffTitle: 'حسابات الموظفين',
  staffSubtitle: 'إدارة حسابات الموظفين المصرح لهم بالدخول',
  addEmployeeTitle: 'إضافة موظف جديد',
  emailOptionalLabel: 'بريد Google (اختياري)',
  emailPlaceholder: 'employee@example.com',
  roleLabel: 'الصلاحية',
  roleEmployee: 'موظف مخزن',
  roleAdmin: 'مدير',
  addEmployeeBtn: 'إضافة الموظف',
  currentStaffTitle: 'الحسابات الحالية',
  youLabel: 'أنت',
  close: 'إغلاق',
  loading: 'جارٍ التحميل...',
  errorGeneric: 'حدث خطأ أثناء الاتصال بالخادم. يرجى المحاولة مرة أخرى.',
  negativeQtyWarning: 'لا يمكن أن تقل الكمية عن صفر.',
} as const;
