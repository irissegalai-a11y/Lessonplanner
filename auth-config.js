/* MathInClass – הגדרות הקודים (רק טביעות אצבע, לא הקודים עצמם).
 * את הקובץ הזה מייצרים בדף set-codes.html במכשיר של איריס, ומדביקים כאן דרך העורך של GitHub.
 * כל עוד שדה ריק – הקוד הישן של אותו תפקיד ממשיך לעבוד.
 * טביעת אצבע = SHA-256 של מפתח PBKDF2 (310,000 סבבים) – אי אפשר לשחזר ממנה קוד ארוך וחזק.
 */
window.MIC_AUTH_CONFIG = {
  v: 1,
  salt: 'b703dac2c5ca7fc91cf10dcfd352a17f',
  iter: 310000,
  admin: '113094c17507a0ec21c09a04bb8e0ebcb16cfc5c4d41fbcdf92ecd1ef1c8ab18',
  staff: '79d57ffedc268eadb08a0755adf5d26ef9cda2df16eeee1cb630c2826788c4cb',
  book: '8790c190697b900bd86f3421e34a4f5db31895d71df8b153240e4976cea4e388'
};
