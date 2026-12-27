import { NavigationMenu, NavigationMenuItem, NavigationMenuList } from '@/shared/ui/ds/navigation-menu';
import { type HTMLProps } from 'react';
import { cn } from '@/shared/utils/cn';
import { NavigationMenuLink } from './navigation-menu-link';
import { getTranslations } from 'next-intl/server';
import { HeaderSettings } from './header-settings';
import { HeaderContainer } from './header-container';
import { BrandLink } from './brand-link';
import { SearchDialog } from '@/features/search';

export const Header = async ({ className }: Readonly<HTMLProps<HTMLDivElement>>) => {
  const t = await getTranslations('TheHeader');

  const NAVIGATION_MENU_ITEMS = [
    {
      href: '/explorer',
      text: t('content'),
    },
    {
      href: '/blog',
      text: t('blog'),
    },
    {
      href: '/contact-me',
      text: t('contactMe'),
    },
  ];

  return (
    <HeaderContainer className={cn('py-1', className)}>
      <div className="grid grid-cols-[1fr_1fr_auto] sm:flex items-center gap-2 -ms-2.5">
        {/* Keep mobile grid until the desktop row can fit without wrapping navigation links. */}
        <BrandLink>{t('etonee123x')}</BrandLink>
        <SearchDialog className="sm:order-2 ms-auto w-fit" />
        <HeaderSettings className="sm:order-3" />
        <NavigationMenu className="col-span-3 sm:order-1">
          <NavigationMenuList className="">
            {NAVIGATION_MENU_ITEMS.map((navigationMenuItem) => {
              return (
                <NavigationMenuItem key={navigationMenuItem.href}>
                  <NavigationMenuLink href={navigationMenuItem.href}>{navigationMenuItem.text}</NavigationMenuLink>
                </NavigationMenuItem>
              );
            })}
          </NavigationMenuList>
        </NavigationMenu>
      </div>
    </HeaderContainer>
  );
};
