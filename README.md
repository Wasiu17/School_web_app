# Cloud Nine - Campus News Platform

## 🎉 Complete Features

### ✅ Authentication System
- **Login/Signup** with email and password
- **Guest Mode** for browsing without account
- **Remember Me** functionality
- **Session Management** (localStorage & sessionStorage)
- **Admin Privileges** (first user or specific email becomes admin)

### ✅ News Feed
- **Card-based Layout** with text, image, and video posts
- **Category Filtering** (All, Gist, Events, Academics, Sports, Opportunities, Others)
- **Like, Comment, Share** buttons on every post
- **Inline Comments** (X/Twitter style) - expands within the card
- **Full Story View** - click any post to read complete article
- **Mobile Responsive** - optimized for all screen sizes

### ✅ Admin Dashboard
- **Manage All Posts** - view, edit, delete any post (including seed posts)
- **Create New Posts** - with image/video upload support
- **User Management** - view all registered users
- **Statistics** - total posts and users count
- **Search Functionality** - filter posts and users
- **Restore Built-in Posts** - one-click restore of seed data
- **Delete Custom Posts** - bulk delete admin-created posts

### ✅ Interactive Features
- **Search Modal** - search posts by title, description, tag
- **Notifications Panel** - slide-in notification drawer
- **Share Modal** - share to WhatsApp, Twitter, Facebook, or copy link
- **Hamburger Menu** - with Admin Dashboard link (only for admins)
- **Profile Modal** - view user info and logout

## 📁 File Structure

```
cloud-nine/
├── index.html          # Main feed page
├── login.html          # Login/Signup page
├── admin.html          # Admin dashboard
├── style.css           # Main styles
├── auth.css            # Login page styles
├── admin.css           # Admin dashboard styles
├── script.js           # Main functionality
├── auth.js             # Authentication logic
├── admin.js            # Admin functionality
├── Font-Cloud-9-Logo.jpg   # Logo image
└── cloud9.jpg          # Favicon
```

## 🚀 Quick Start

1. **Open the website:**
   - Start with `login.html` OR `index.html`
   - Index.html allows browsing without login

2. **Create Admin Account:**
   - **Option 1:** First person to signup becomes admin automatically
   - **Option 2:** Signup with email: `admin@cloudnine.com` (becomes admin)

3. **Test Features:**
   - Browse posts as guest
   - Click like/comment → prompted to login
   - Login to interact fully
   - Admin can access dashboard via hamburger menu

## 💾 Data Storage

All data stored in **browser localStorage**:
- `cloudNineUsers` - Array of user accounts
- `cloudNineSession` - Current user session
- `cloudNinePosts` - All posts (admin + seed)
- `cloudNineComments` - Comments keyed by post ID

## 🎨 Design Features

### Color Scheme
- Primary Blue: `#1A73E8`
- Background: `#f0f4f8`
- Text Dark: `#1a1a2e`
- Border: `#e4e8f0`

### Category Tags
- **Gist** - Yellow
- **Academics** - Blue
- **Events** - Purple
- **Sports** - Orange
- **Opportunities** - Green
- **Others** - Gray

### Responsive Breakpoints
- Desktop: > 640px
- Tablet: 640-900px
- Mobile: ≤ 640px

## 🔧 Admin Features

### Access Admin Dashboard
1. Login with admin account
2. Click hamburger menu (☰)
3. Select "Admin Dashboard"

### Manage Posts
- **View All** - Including 10 seed posts + custom posts
- **Edit Post** - Click edit button → opens in Create section
- **Delete Post** - Confirmation modal before deletion
- **Search** - Filter posts by title/description
- **Restore** - Restore deleted seed posts
- **Bulk Delete** - Remove all custom admin posts

### Create Post
- Fill in title, category, description, full content
- Choose post type: Text, Image, or Video
- Upload media files (images/videos)
- Preview before publishing

### View Users
- See all registered users
- User roles (Admin/User)
- Search by name or email

## 📱 Mobile Features

### Bottom Navigation
- Home
- Search
- Alerts
- (Profile moved to top header)

### Inline Comments
- Click comment button on any post
- Comments expand within the card (X/Twitter style)
- Smooth slide-down animation
- Add comments inline
- Click again to collapse

### Touch-Optimized
- Large tap targets
- Swipeable categories
- Responsive images
- Fast loading

## 🔐 Authentication Flow

### Without Login
- ✅ Browse all posts
- ✅ View full stories
- ✅ See comments
- ❌ Cannot like posts
- ❌ Cannot comment
- ❌ Cannot access admin features

### As Guest
- ✅ Everything above
- ❌ Prompted to create account for interactions

### As Logged-In User
- ✅ Like posts
- ✅ Comment on posts
- ✅ Share posts
- ✅ View full stories
- ✅ All browsing features

### As Admin
- ✅ Everything above
- ✅ Access admin dashboard
- ✅ Create/Edit/Delete posts
- ✅ View all users
- ✅ Manage all content

## 🎯 Key Interactions

### Like Button
- Click to like/unlike
- Heart fills with red color
- Counter increments/decrements
- Requires login

### Comment Button
- Click to expand inline comments
- Shows all comments for that post
- Add comment at bottom
- Collapse by clicking again
- Requires login to add comments

### Share Button
- Opens share modal
- Options: WhatsApp, Twitter, Facebook, Copy Link
- Unique URL per post
- Works for all users

## 🐛 Troubleshooting

### Buttons Not Showing
1. Clear browser cache (Ctrl+Shift+Delete)
2. Hard reload (Ctrl+F5)
3. Check browser console for errors
4. Verify all CSS/JS files are in same folder

### Can't Login as Admin
1. Clear localStorage: `localStorage.clear()`
2. Signup again (first user = admin)
3. Or use email: `admin@cloudnine.com`

### Comments Not Appearing
1. Check localStorage for `cloudNineComments`
2. Ensure you're logged in (not guest)
3. Refresh page after commenting

### Posts Not Loading
1. Check browser console
2. Verify `cloudNinePosts` in localStorage
3. Click "Restore Built-ins" in admin dashboard

## 📊 Built-in Sample Posts

10 seed posts included:
1. Campus WiFi Down (Gist)
2. Library Hours Extended (Academics)
3. Inter-Faculty Debate (Events - Video)
4. Exam Timetable Released (Academics)
5. Shell Internship (Opportunities)
6. Cafeteria Menu Update (Gist)
7. Football Team Finals (Sports)
8. Cultural Day Registration (Events)
9. Basketball Trials (Sports)

## 🎨 Customization

### Change Brand Colors
Edit CSS variables in `style.css`:
```css
:root {
    --blue: #1A73E8;
    --bg: #f0f4f8;
    --white: #ffffff;
    --text-dark: #1a1a2e;
    --text-mid: #444;
    --text-light: #888;
    --border: #e4e8f0;
}
```

### Change Logo
Replace `Font-Cloud-9-Logo.jpg` with your logo
Update favicon in `login.html`

### Add Categories
1. Add to category bar in `index.html`
2. Add to dropdown in `admin.html`
3. Add CSS class in `style.css`
4. Add to TAG_CLASS_MAP in `script.js`

## 🚀 Deployment

### Option 1: Simple Hosting
Upload all files to any web host
No server-side code needed
Works with: GitHub Pages, Netlify, Vercel

### Option 2: Local Testing
1. Open `index.html` in browser
2. Or use Live Server (VS Code extension)
3. Or run: `python -m http.server 8000`

## 📝 Notes

- **No Backend Required** - Fully client-side
- **Data Persistence** - Uses localStorage only
- **Image URLs** - Uses Unsplash for sample images
- **Video Posts** - Placeholder for video files
- **Mobile First** - Optimized for mobile devices
- **Modern Browsers** - Works on Chrome, Firefox, Safari, Edge

## 🎓 Perfect For

- Campus news platforms
- Student communities
- University announcements
- Event notifications
- Academic updates
- Social engagement

---

**Built with ❤️ for campus communities**
**Version:** 1.0.0
**Last Updated:** 2025
