// $License: NOLICENSE
//--------------------------------------------------------------------------------
/**
  @file $relPath
  @copyright $copyright
  @author sakaryag
  
  @brief Test Project Execution Script
  
  This script provides a command-line interface for executing test project lifecycle steps.
  It is designed to be called from the TfCustomized UI or command line to create, start,
  run test managers, and cleanup test projects with customizable step execution.
  
  @par Usage:
  @code
  WCCOActrl -proj  TfCustomized testProject.ctl testProjConfigFile -n -ETM.WinCCOA.TestFramework.project.steps=<steps>
  @endcode
  
  @par Parameters:
  - @c configPath : Full path to the test project JSON configuration file (required)
  - @c -ETM.WinCCOA.TestFramework.project.steps : Comma-separated list of steps to execute
  - @c -ETM.WinCCOA.TestFramework.project.autoStartTimeOut : Timeout in seconds for project start (default: 60)
  
  @par Available Steps:
  - @c create : Creates the test project directory structure and configuration
  - @c start : Starts the test project (launches PMON and required managers)
  - @c startTestManagers : Starts all test managers defined in the project configuration
  - @c stop : Stops the running project (PMON shutdown)
  - @c delete : Deletes the test project directory and all associated files
  - @c cleanUpAfterTest : Combination of stop and delete (cleanup after test completion)
  
  @par Exit Codes:
  - 0 : Success - All specified steps completed successfully
  - 1 : Failure during project creation step
  - 2 : Failure during project start step
  - 3 : Failure during test manager start or test validation step
  - 4 : Failure during project stop step
  - 5 : Failure during project deletion step
  
  @par Examples:
  
  Full test execution with cleanup:
  @code
  WCCOActrl -proj TfCustomized "testProject.ctl" "E:\TestSuites\suite_Example\testProj.config" 
    -n -ETM.WinCCOA.TestFramework.project.steps=create,start,startTestManagers,cleanUpAfterTest
  @endcode
  
  Create and start only (for manual testing):
  @code
  WCCOActrl -proj TfCustomized "testProject.ctl" "E:\TestSuites\suite_Example\testProj.config" 
    -n -ETM.WinCCOA.TestFramework.project.steps=create,start
  @endcode
  
  Run tests on existing project:
  @code
  WCCOActrl -proj TfCustomized "testProject.ctl" "E:\TestSuites\suite_Example\testProj.config" 
    -n -ETM.WinCCOA.TestFramework.project.steps=startTestManagers
  @endcode
  
  Cleanup existing project:
  @code
  WCCOActrl -proj TfCustomized testProject.ctl "E:\TestSuites\suite_Example\testProj.config" 
    -n -ETM.WinCCOA.TestFramework.project.steps=stop,delete
  @endcode
  
  @note The default steps (if not specified) are: create, start, startTestManagers
  @note Steps are executed sequentially in the order specified
  @note If any step fails, the script exits immediately with the corresponding exit code
  
  @see TfTestProject class for project management functionality
  @see CommandLineArguments class for ETM parameter parsing
  @see testProject.pnl for UI integration
  
  @date March 2026
*/

//--------------------------------------------------------------------------------
// Libraries used (#uses)
#uses "classes/CommandLineArguments"
#uses "classes/testFramework/testProject/TfTestProject"


//--------------------------------------------------------------------------------
// Variables and Constants

//--------------------------------------------------------------------------------

void main(string configPath, ...)
{
  va_list list;
  int count = va_start(list);
  CommandLineArguments cli = CommandLineArguments("ETM", "WinCCOA.TestFramework.project");
  cli.readArguments(list, count);
  va_end(list);

  const dyn_string steps = cli.getSettingsListValue("steps", ",", makeDynString("create", "start", "startTestManagers"));

  TfTestProject proj;
  proj.initFromJsonFile(configPath);


  if (steps.contains("create") && proj.create() != 0)
    exit(1);

  if (steps.contains("start") && proj.start(cli.getSettingsValue("autoStartTimeOut", 60)) != 0)
    exit(2);

  if (steps.contains("startTestManagers") && proj.startTestManagers() != 0 && proj.validateTests() != 0)
    exit(3);

  if ((steps.contains("cleanUpAfterTest") || steps.contains("stop")) && proj.stopPmon() != 0)
    exit(4);

  if ((steps.contains("cleanUpAfterTest") || steps.contains("delete")) && proj.deleteProj() != 0)
    exit(5);

  exit(0);
}

