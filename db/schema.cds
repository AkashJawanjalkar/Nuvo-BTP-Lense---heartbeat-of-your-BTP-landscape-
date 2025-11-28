namespace domo;

using { cuid, managed } from '@sap/cds/common';

entity Department : cuid, managed {
    deptCode    : String(10);
    deptName    : String(100);
    description : String(255);
}

entity SubDepartment : cuid, managed {
    subDeptCode : String(10);
    subDeptName : String(100);
    dept        : Association to Department;
}

entity Student : cuid, managed {
    studentId   : String(20);
    firstName   : String(80);
    lastName    : String(80);
    email       : String(120);
    dept        : Association to Department;
    subDept     : Association to SubDepartment;
    dob         : Date;
    active      : Boolean default true;
}
