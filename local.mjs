import {existsSync,lstatSync,mkdirSync,readFileSync,writeFileSync,constants,openSync,closeSync,fstatSync,ftruncateSync} from "node:fs";

// Local state is never served or included in the release tree.
function path(name) {
  if (!["preview","baseline","review"].includes(name)) throw new Error("Unknown local record");
  mkdirSync(".alley",{recursive:true,mode:0o700});
  if (!lstatSync(".alley").isDirectory()) throw new Error("Unsafe local directory");
  const file=".alley/"+name+".json";
  if (existsSync(file)) {
    const stat=lstatSync(file);
    if (!stat.isFile() || stat.nlink!==1) throw new Error("Unsafe local file");
  }
  return file;
}
export function read(name) {
  const file=path(name);
  return existsSync(file)? JSON.parse(readFileSync(file,"utf8")):null;
}
export function write(name,value) {
  const file=path(name);
  const fd=openSync(file,constants.O_WRONLY|constants.O_CREAT|(constants.O_NOFOLLOW??0),0o600);
  try {
    if(fstatSync(fd).nlink!==1) throw new Error("Unsafe file");
    ftruncateSync(fd);
    writeFileSync(fd,JSON.stringify(value,null,2)+"\n");
  } finally {closeSync(fd)}
}
