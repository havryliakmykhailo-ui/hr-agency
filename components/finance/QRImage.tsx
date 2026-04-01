import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export const QRImage: React.FC<{ text: string; className?: string }> = ({ text, className }) => {
  const [url, setUrl] = useState<string>('');
  useEffect(() => {
    QRCode.toDataURL(text, { width: 500, margin: 2 }).then(setUrl).catch(console.error);
  }, [text]);
  return url ? (
    <img src={url} alt="QR Code" className={className} />
  ) : (
    <div className={`animate-pulse bg-surface-200 dark:bg-surface-800 ${className}`}></div>
  );
};
