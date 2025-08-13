

  // Sticky Nav
  let headerDiv = document.querySelector('header#header_main');
  let headerGroup = document.querySelector('.header_group');

  if (headerDiv.classList.contains('sticky-header')) {
    window.addEventListener('scroll', (e) => {
      if (window.pageYOffset > headerDiv.offsetTop) {
        headerGroup.classList.add('sticky-active');
      } else {
        headerGroup.classList.remove('sticky-active');
      }
    });
  }

  if (headerDiv.classList.contains('sticky-header')) {
    headerGroup.classList.add('sticky_div');
  }

  // Hamburger Menu
  let hamburgerBtn = document.querySelector('#nav_mobile_btn');
  let navMobile = document.querySelector('#nav_mobile');
  let header = document.querySelector('header');

  hamburgerBtn.addEventListener('click', (e) => {
    header.classList.toggle('hamburger-active');
    if (header.classList.contains('header_2_active')) {
      header.classList.toggle('header_2');
    }
  });

  let menuItem = navMobile.querySelectorAll('.menu-item');
  menuItem.forEach((item) => {
    let subMenu = item.querySelector('.sub-menu');
    let icon = item.querySelector('.menu-link .dropdown-icon');
    if (subMenu) {
      icon.addEventListener('click', (e) => {
        e.preventDefault();
        icon.classList.toggle('rotate-[-90deg]');
        subMenu.classList.toggle('hidden');
        subMenu.classList.toggle('flex');
      });
    }
    if (subMenu) {
      subMenu.querySelectorAll('li').forEach((subItem) => {
        let subIcon = subItem.querySelector('.dropdown-icon');
        if (subIcon) {
          subIcon.addEventListener('click', (subEvent) => {
            subEvent.preventDefault();
            subItem.querySelector('.sub-menu2').classList.toggle('hidden');
          });
        }
      });
    }
  });

  // Close Hamburger

  // --------- Mega Menu
  function megaTabStatus(status, el) {
    let children = el.querySelectorAll('a,button');
    if (status == 'true') {
      children.forEach((child) => {
        child.setAttribute('tabindex', '-1');
      });
    } else {
      children.forEach((child) => {
        child.setAttribute('tabindex', '0');
      });
    }
  }

  let megaIndex = document.querySelectorAll('[data-mega]');
  let menuIndex = document.querySelectorAll(`[data-menu]`);

  if (megaIndex) {
    megaIndex.forEach((item) => {
      megaTabStatus('true', item);
      let indexOfMega = item.getAttribute('data-mega');
      let menuItem = document.querySelector(`[data-menu="${indexOfMega}"]`);
      if (menuItem) {
        menuItem.classList.add('mega_menu_item');
        let menuIcon = menuItem.querySelector('.dropdown-icon');
        let menuLink = menuItem.querySelector('.menu-link');
        menuLink.setAttribute('aria-controls', `${indexOfMega}-mega-item`);
        let subMenu = menuItem.querySelector('.sub-menu');
        if (subMenu) {
          subMenu.classList.add('opacity-0');
          subMenu.classList.add('pointer-events-none');
          menuIcon.classList.add('mobile-icon');
        }
        menuIcon.classList.remove('hidden');
        menuIcon.classList.add('flex');
        menuLink.setAttribute('aria-controls', `${indexOfMega}-mega-item`);
        menuItem.addEventListener('mouseenter', (e) => {
          menuLink.setAttribute('aria-expanded', 'true');
          item.classList.add(`mega_item_active`);
          item.classList.remove(`opacity-0`);
        });
        menuItem.addEventListener('mouseleave', (e) => {
          menuLink.setAttribute('aria-expanded', 'false');
          item.classList.remove(`mega_item_active`);
          item.classList.add(`opacity-0`);
        });

        menuLink.addEventListener('keyup', (e) => {
          let itemLinks = item.querySelectorAll('a,button');
          if (e.key === ' ' || e.key === 'ArrowDown') {
            megaIndex.forEach((mainItem) => {
              document.querySelectorAll(`[data-menu] .menu-link`).forEach((mainLink) => {
                mainLink.setAttribute('aria-expanded', 'false');
                mainLink.classList.add('aria-hidden-active');
              });
              mainItem.classList.remove(`mega_item_active`);
              mainItem.classList.add(`opacity-0`);
            });
            menuLink.setAttribute('aria-expanded', 'true');
            menuLink.classList.remove('aria-hidden-active');
            item.classList.add(`mega_item_active`);
            item.classList.remove(`opacity-0`);
            itemLinks[0].focus();
            megaTabStatus('false', item);
          } else if (e.key === 'ArrowUp') {
            menuLink.setAttribute('aria-expanded', 'false');
            menuLink.classList.add('aria-hidden-active');
            item.classList.remove(`mega_item_active`);
            item.classList.add(`opacity-0`);
            megaTabStatus('true', item);
          }
        });
      }
    });
  }

  // Close Hamburger
  document.addEventListener('keyup', (e) => {
    if (e.key === 'Escape') {
      document.querySelector('header').classList.remove('hamburger-active');
      hamburgerBtn.setAttribute('aria-expanded', 'false');
    }
  });

  let clickItems = document.querySelectorAll('.menu-link');

  if (clickItems) {
    clickItems.forEach((item) => {
      let subMenu = item.parentElement.querySelector('.sub-menu');

      if (item.hasAttribute('aria-controls') && !item.getAttribute('aria-controls').includes('mega')) {
        item.addEventListener('keyup', (e) => {
          if (e.key === 'ArrowDown') {
            subMenu.style.display = 'block';
            item.setAttribute('aria-expanded', 'true');
          } else if (e.key === 'ArrowUp') {
            subMenu.style.display = 'none';
            item.setAttribute('aria-expanded', 'false');
          }
        });
      }
    });
    let subLinks = document.querySelectorAll('.sub-menu .sub-link');

    if (subLinks) {
      subLinks.forEach((subLink) => {
        let subMenu2 = subLink.parentElement.querySelector('.sub-menu2');
        subLink.addEventListener('keyup', (e) => {
          if (e.key === 'ArrowDown') {
            subMenu2.style.display = 'block';
            subLink.setAttribute('aria-expanded', 'true');
          } else if (e.key === 'ArrowUp') {
            subMenu2.style.display = 'none';
            subLink.setAttribute('aria-expanded', 'false');
          }
        });
      });
    }
  }

  // Mega Links Open
  let menuItems = document.querySelectorAll('.mega-bottom .menu-item');
  if (menuItems) {
    menuItems.forEach((item) => {
      if (item.querySelector('.sub-menu')) {
        item.querySelector('.menu-link').addEventListener('click', (e) => {
          e.preventDefault();
          item.querySelector('.sub-menu').classList.remove('scale-x-0');
        });
        if (item.querySelector('.sub-menu2')) {
          let subMenuItem = item.querySelector('.sub-menu li');
          subMenuItem.addEventListener('click', (e) => {
            e.preventDefault();
            subMenuItem.querySelector('.sub-menu2').classList.remove('scale-x-0');
          });
        }
        item.querySelectorAll('.back').forEach((backBtn) => {
          backBtn.addEventListener('click', (e) => {
            item.querySelector('.sub-menu').classList.add('scale-x-0');
            if (item.querySelector('.sub-menu2')) {
              item.querySelector('.sub-menu2').classList.add('scale-x-0');
            }
          });
        });
      }
    });
  }

  let hoverMegaItems = document.querySelectorAll('.mega-item-main');
  let hoverMegaLinks = document.querySelectorAll(".mega_menu_item")
  if (hoverMegaItems) {
    hoverMegaItems.forEach((item) => {    
      item.addEventListener('mouseenter', (e) => {
        let megaIndex = e.target.getAttribute("data-mega")        
        item.classList.add('mega_item_active');
        hoverMegaLinks[megaIndex].classList.add("active-mega")
      });
      item.addEventListener('mouseleave', (e) => {
        let megaIndex = e.target.getAttribute("data-mega")
        item.classList.remove('mega_item_active');
        hoverMegaLinks[megaIndex].classList.remove("active-mega")
      });
    });
  }

