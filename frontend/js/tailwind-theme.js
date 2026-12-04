// Shared Tailwind CSS CDN theme aligned with CourseHub.png (#1A88F8)
if (window.tailwind) {
  window.tailwind.config = {
    theme: {
      extend: {
        colors: {
          brand: {
            50: '#EFF8FF',
            100: '#DBEAFE',
            200: '#BFDBFE',
            300: '#93C5FD',
            400: '#4DA6FF',
            500: '#1A88F8',
            600: '#0B6FD8',
            700: '#095ABA',
            800: '#0F3E82',
            900: '#0F2952',
            950: '#09152B',
          },
        },
        fontFamily: {
          sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
          display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
          certificate: ['Playfair Display', 'Georgia', 'Times New Roman', 'serif'],
        },
      },
    },
  };
}
