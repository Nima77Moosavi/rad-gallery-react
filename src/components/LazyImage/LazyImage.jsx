import React from "react";

const LazyImage = ({
  src,
  alt = "",
  priority = false,
  className,
  width,
  height,
  ...rest
}) => (
  <img
    src={src}
    alt={alt}
    className={className}
    width={width}
    height={height}
    loading={priority ? "eager" : "lazy"}
    fetchPriority={priority ? "high" : "auto"}
    decoding="async"
    {...rest}
  />
);

export default LazyImage;
