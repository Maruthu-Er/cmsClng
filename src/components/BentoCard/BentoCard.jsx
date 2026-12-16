import { motion } from 'framer-motion';
import './BentoCard.css';

const MOTION_TAGS = {
  section: motion.section,
  div: motion.div,
  article: motion.article,
  aside: motion.aside,
};

/**
 * Reusable Bento-grid card container with optional header, right action slot,
 * coral accent variant, and Framer Motion scroll-triggered reveal animation.
 */
export function BentoCard({
  children,
  title,
  subtitle,
  action,
  stagger,
  variant = 'default',
  noPadding = false,
  className = '',
  as = 'section',
  style,
  ...rest
}) {
  const MotionTag = MOTION_TAGS[as] || motion.section;
  const staggerClass =
    typeof stagger === 'number' && stagger >= 1 && stagger <= 8
      ? `stagger-${stagger}`
      : '';

  const delaySec =
    typeof stagger === 'number' && stagger > 0
      ? Math.min((stagger - 1) * 0.05, 0.35)
      : 0;

  const variantClass = variant === 'accent' || variant === 'coral' ? 'bento-card--accent' : '';
  const paddingClass = noPadding ? 'bento-card-ui--no-padding' : '';

  const hasHeader = Boolean(title || subtitle || action);

  return (
    <MotionTag
      className={`bento-card bento-card-ui ${variantClass} ${paddingClass} ${staggerClass} ${className}`.trim()}
      style={style}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, delay: delaySec, ease: [0.16, 1, 0.3, 1] }}
      {...rest}
    >
      {hasHeader && (
        <header className="bento-card-ui__header">
          <div className="bento-card-ui__titles">
            {title && <h2 className="bento-card-ui__title">{title}</h2>}
            {subtitle && <p className="bento-card-ui__subtitle">{subtitle}</p>}
          </div>
          {action && <div className="bento-card-ui__action">{action}</div>}
        </header>
      )}
      <div className="bento-card-ui__body">{children}</div>
    </MotionTag>
  );
}

export default BentoCard;
