using domo as db from '../db/schema';

service DomoService {
    entity Departments      as projection on db.Department;
    entity SubDepartments   as projection on db.SubDepartment;
    entity Students         as projection on db.Student;

    action getAccessToken() returns String;
    action ConstData() returns String;
    
     
    // Action to fetch monthly usage
    action fetchUsage(fromDate: String,
                      toDate: String) returns String;

    // Action to fetch monthly cost
    action fetchCost(fromDate: String,
                     toDate: String)  returns String;
}

