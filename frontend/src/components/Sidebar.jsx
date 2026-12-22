import React from "react";
import { FaBook, FaBolt, FaSignOutAlt } from "react-icons/fa";
import { CgProfile } from "react-icons/cg";
import { Link, NavLink } from "react-router-dom";
import "../css/Sidebar.css";

function Sidebar({ user_id }) {
  const handleLogout = () => {
    try {
      localStorage.removeItem('user');
    } catch {
      /* storage not available, nothing to clear */
    }
  };

  const navClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`;

  return (
    <nav className="sidebar" aria-label="Main">
      <div className="sidebar-brand">
        <Link to={`/${user_id}`} aria-label="ClashCards home" className="cc-hex sidebar-mark">
          <FaBolt />
        </Link>
      </div>
      <div className="sidebar-links">
        <NavLink to={`/${user_id}`} end className={navClass}>
          <FaBook className="brand-icon" />
          <span className="icon-title">Library</span>
        </NavLink>
        <NavLink to={`/profile/${user_id}`} className={navClass}>
          <CgProfile className="brand-icon" />
          <span className="icon-title">Profile</span>
        </NavLink>
        <Link to="/login" className="nav-link nav-link--logout" onClick={handleLogout}>
          <FaSignOutAlt className="brand-icon" />
          <span className="icon-title">Log out</span>
        </Link>
      </div>
    </nav>
  );
}

export default Sidebar;